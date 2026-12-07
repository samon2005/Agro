-- CB-61 a CB-66 (José, 7 dic 2026)

-- CB-61: el contrato a término fijo lleva también la fecha en que empieza.
-- Los que ya existen quedan sin ella y la piden la próxima vez que se editen.
alter table public.profiles add column if not exists fecha_inicio_contrato date;

-- CB-62: cuándo quedó completo el registro de la finca. El stepper del Resumen
-- desaparece con esta fecha y no vuelve, aunque después se borre algo.
alter table public.fincas add column if not exists registro_completo_en timestamptz;

-- CB-62 y CB-63: los equipos se registran aunque la finca no tenga lotes
alter table public.equipos_aves alter column lote_id drop not null;

-- CB-64: hasta qué día rige el consumo que se definió en esa fecha.
-- null = un día normal, o un consumo de antes de esta regla (no bloquea).
alter table public.produccion_diaria_aves add column if not exists consumo_hasta date;
alter table public.produccion_diaria_aves drop constraint if exists consumo_hasta_despues;
alter table public.produccion_diaria_aves add constraint consumo_hasta_despues check (consumo_hasta is null or consumo_hasta >= fecha);
create index if not exists idx_produccion_consumo_hasta on public.produccion_diaria_aves (finca_id, lote_id, fecha desc) where consumo_hasta is not null;

-- La tarea "Cambiar el consumo" de un lote: se rehace sola al cambiar la fecha
alter table public.tareas_operarios add column if not exists consumo_lote_id uuid references public.lotes_aves(id) on delete cascade;
create index if not exists idx_tareas_consumo_lote on public.tareas_operarios (consumo_lote_id) where consumo_lote_id is not null;

-- ── CB-62: marcar el registro completo ──
-- La base revisa los 4 pasos: no basta con que la pantalla lo diga.
create or replace function public.registro_finca_completo(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from fincas f where f.id = p_finca
      and (nullif(trim(f.municipio), '') is not null or nullif(trim(f.departamento), '') is not null or (f.latitud is not null and f.longitud is not null)))
    and exists (select 1 from instalaciones i where i.finca_id = p_finca and i.especie = 'aves_ponedoras')
    and exists (select 1 from tipos_alimento_aves t where t.finca_id = p_finca and t.activo)
    and exists (select 1 from lotes_aves l where l.finca_id = p_finca)
    and exists (select 1 from equipos_aves e where e.finca_id = p_finca);
$$;
revoke execute on function public.registro_finca_completo(uuid) from anon, authenticated, public;

create or replace function public.marcar_registro_completo(p_finca uuid)
returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if not es_administrador_finca(p_finca) then
    raise exception 'Solo el Dueño y el Administrador configuran la finca' using hint = 'sin_permiso';
  end if;
  if not registro_finca_completo(p_finca) then return false; end if;
  update fincas set registro_completo_en = now() where id = p_finca and registro_completo_en is null;
  return true;
end;
$$;
revoke execute on function public.marcar_registro_completo(uuid) from anon, public;
grant execute on function public.marcar_registro_completo(uuid) to authenticated;

-- Las fincas que ya están completas nunca ven el stepper
update public.fincas set registro_completo_en = now()
 where registro_completo_en is null and registro_finca_completo(id);

-- ── CB-64: la tarea de cambiar el consumo, 2 días antes de que venza ──
create or replace function public.programar_cambio_consumo(p_lote uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  hoy date := (now() at time zone 'America/Bogota')::date;
  meses text[] := array['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
  l record;
  v_hasta date;
  v_texto text;
begin
  -- Al borrar un lote o una finca entera sus días se van en cascada: no hay a quién avisar
  select x.id, x.nombre, x.finca_id, x.instalacion_id, x.estado into l
    from lotes_aves x join fincas f on f.id = x.finca_id where x.id = p_lote;
  if not found then return; end if;

  if l.estado in ('activo', 'preparacion') then
    select consumo_hasta into v_hasta from produccion_diaria_aves
     where lote_id = p_lote and alimento_kg > 0 and consumo_hasta is not null
     order by fecha desc limit 1;
  end if;

  if v_hasta is not null then
    v_texto := format('Cambiar el consumo de %s: rige hasta el %s %s', l.nombre, extract(day from v_hasta)::int, meses[extract(month from v_hasta)::int]);
  end if;

  delete from tareas_operarios
   where consumo_lote_id = p_lote and estado <> 'completada' and descripcion is distinct from v_texto;

  if v_texto is null then return; end if;

  insert into tareas_operarios (finca_id, operario_id, descripcion, fecha, instalacion_id, prioridad, repetir, notas, consumo_lote_id)
  select l.finca_id, m.perfil_id, v_texto, greatest(hoy, v_hasta - 2), l.instalacion_id, 'alta', 'no',
         'Define el consumo nuevo con su fecha "Rige hasta". Después de esa fecha el galpón no deja registrar el día.', p_lote
    from finca_miembros m
   where m.finca_id = l.finca_id and m.rol in ('propietario', 'administrador', 'zootecnista', 'asesor')
     and not exists (select 1 from tareas_operarios t where t.consumo_lote_id = p_lote and t.operario_id = m.perfil_id and t.descripcion = v_texto);
end;
$$;
revoke execute on function public.programar_cambio_consumo(uuid) from anon, authenticated, public;

create or replace function public.trg_programar_cambio_consumo()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'INSERT' then
    if new.consumo_hasta is not null then perform programar_cambio_consumo(new.lote_id); end if;
  elsif tg_op = 'DELETE' then
    if old.consumo_hasta is not null then perform programar_cambio_consumo(old.lote_id); end if;
  elsif new.consumo_hasta is distinct from old.consumo_hasta
     or (new.consumo_hasta is not null and (new.fecha <> old.fecha or (new.alimento_kg > 0) <> (old.alimento_kg > 0))) then
    perform programar_cambio_consumo(new.lote_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.trg_programar_cambio_consumo() from anon, authenticated, public;
drop trigger if exists programar_cambio_consumo on public.produccion_diaria_aves;
create trigger programar_cambio_consumo after insert or update or delete on public.produccion_diaria_aves
  for each row execute function public.trg_programar_cambio_consumo();

-- Cuando el lote sale (o se le corrige el nombre), su tarea pendiente se rehace o se quita
create or replace function public.trg_lote_cambio_consumo()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.estado is distinct from old.estado or new.nombre is distinct from old.nombre then
    perform programar_cambio_consumo(new.id);
  end if;
  return null;
end;
$$;
revoke execute on function public.trg_lote_cambio_consumo() from anon, authenticated, public;
drop trigger if exists lote_cambio_consumo on public.lotes_aves;
create trigger lote_cambio_consumo after update of estado, nombre on public.lotes_aves
  for each row execute function public.trg_lote_cambio_consumo();

-- ── CB-66 (ajusta CB-07): el Dueño también elimina su finca ──
-- Solo el Dueño (fincas.propietario_id) y la cuenta administradora de la
-- plataforma en las fincas a su cargo. El Administrador de finca y los demás, no.
create or replace function public.puede_eliminar_finca(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from fincas f where f.id = p_finca
    and (f.propietario_id = auth.uid() or (es_admin() and f.soporte_admin)));
$$;
revoke execute on function public.puede_eliminar_finca(uuid) from anon, public;
grant execute on function public.puede_eliminar_finca(uuid) to authenticated;

create or replace function public.admin_finca_a_eliminar(p_finca uuid)
returns table(nombre text, miembros bigint, lotes bigint, registros bigint, ventas bigint)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not puede_eliminar_finca(p_finca) then
    raise exception 'Solo el Dueño de la finca puede eliminarla' using hint = 'sin_permiso';
  end if;
  return query
  select f.nombre,
    (select count(*) from finca_miembros m where m.finca_id = f.id),
    (select count(*) from lotes_aves l where l.finca_id = f.id)
      + (select count(*) from lotes_pollo l where l.finca_id = f.id)
      + (select count(*) from lotes_cerdos l where l.finca_id = f.id),
    (select count(*) from produccion_diaria_aves x where x.finca_id = f.id),
    (select count(*) from ventas_huevos_aves v where v.finca_id = f.id)
      + (select count(*) from ventas_pollo v where v.finca_id = f.id)
      + (select count(*) from ventas_cerdos v where v.finca_id = f.id)
      + (select count(*) from ventas_aves_lote v where v.finca_id = f.id)
  from fincas f where f.id = p_finca;
end;
$$;
revoke execute on function public.admin_finca_a_eliminar(uuid) from anon, public;
grant execute on function public.admin_finca_a_eliminar(uuid) to authenticated;

create or replace function public.eliminar_finca(p_finca uuid, p_nombre text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  v_nombre text;
begin
  if not puede_eliminar_finca(p_finca) then
    raise exception 'Solo el Dueño de la finca puede eliminarla' using hint = 'sin_permiso';
  end if;
  select nombre into v_nombre from fincas where id = p_finca;
  if trim(coalesce(p_nombre, '')) <> trim(v_nombre) then
    raise exception 'El nombre no coincide: no se eliminó' using hint = 'nombre_distinto';
  end if;
  delete from fincas where id = p_finca;
end;
$$;
revoke execute on function public.eliminar_finca(uuid, text) from anon, public;
grant execute on function public.eliminar_finca(uuid, text) to authenticated;
