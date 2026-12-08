-- CB-30: hora de inicio, hora de fin y duración de las labores con los animales.

-- Qué labor es la tarea. Vacío = no interviene a los animales y no tiene botones.
alter table public.tareas_operarios add column if not exists labor text
  check (labor in ('recoleccion', 'vacunacion', 'pesaje', 'desinfeccion', 'tratamiento', 'otra'));

create table if not exists public.labores_animales (
  id uuid primary key default gen_random_uuid(),
  finca_id uuid not null references public.fincas(id) on delete cascade,
  tarea_id uuid references public.tareas_operarios(id) on delete set null,
  labor text not null check (labor in ('recoleccion', 'vacunacion', 'pesaje', 'desinfeccion', 'tratamiento', 'otra')),
  operario_id uuid references public.profiles(id) on delete set null,
  -- El nombre de la persona y del galpón, como eran ese día
  persona text,
  lugar text,
  instalacion_id uuid references public.instalaciones(id) on delete set null,
  -- El lote de aves que estaba en el galpón, para cruzar después con la postura
  lote_id uuid references public.lotes_aves(id) on delete set null,
  fecha date not null,
  -- Se guardan al minuto: la duración es la resta de las horas que se ven
  inicio timestamptz not null,
  fin timestamptz,
  duracion_min integer generated always as ((extract(epoch from (fin - inicio)) / 60)::integer) stored,
  -- La persona puso la hora de fin otro día porque olvidó tocar Finalizar
  fin_a_mano boolean not null default false,
  corregida_por text,
  corregida_en timestamptz,
  created_at timestamptz not null default now(),
  check (fin is null or (fin >= inicio and fin <= inicio + interval '24 hours'))
);
create index if not exists idx_labores_animales_finca_fecha on public.labores_animales (finca_id, fecha);
create index if not exists idx_labores_animales_tarea on public.labores_animales (tarea_id);
create index if not exists idx_labores_animales_operario on public.labores_animales (operario_id);
create index if not exists idx_labores_animales_instalacion on public.labores_animales (instalacion_id);
create index if not exists idx_labores_animales_lote on public.labores_animales (lote_id);
-- Una persona no lleva dos labores a la vez. La que quedó abierta otro día no
-- bloquea las de hoy.
create unique index if not exists idx_labores_animales_en_curso
  on public.labores_animales (finca_id, operario_id, fecha) where fin is null;

-- Todos los de la finca las ven; se escriben solo con las funciones de abajo,
-- que ponen la hora del servidor y revisan quién puede.
alter table public.labores_animales enable row level security;
revoke all on public.labores_animales from anon, authenticated;
grant select on public.labores_animales to authenticated;
drop policy if exists "Miembros ven labores_animales" on public.labores_animales;
create policy "Miembros ven labores_animales" on public.labores_animales
  for select to authenticated using (es_miembro_finca(finca_id));

-- La tarea que se repite conserva su labor (lo demás, igual que en la 065)
create or replace function public.trg_tarea_completada()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.estado = 'completada' and old.estado is distinct from 'completada' then
    new.completada_en := now();
    new.completada_por := auth.uid();
    if new.repetir <> 'no' then
      insert into tareas_operarios (finca_id, operario_id, descripcion, fecha, hora_inicio, hora_fin, instalacion_id, prioridad, repetir, notas, viene_de, labor)
      values (new.finca_id, new.operario_id, new.descripcion,
              new.fecha + case new.repetir when 'diaria' then 1 else 7 end,
              new.hora_inicio, new.hora_fin, new.instalacion_id, new.prioridad, new.repetir, new.notas, new.id, new.labor)
      on conflict do nothing;
    end if;
  elsif new.estado <> 'completada' and old.estado = 'completada' then
    new.completada_en := null;
    new.completada_por := null;
  end if;
  return new;
end;
$$;

/** Administrador y Zootecnista corrigen las labores de los demás */
create or replace function public.puede_corregir_labores(finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(rol_en_finca(finca) in ('propietario', 'administrador', 'zootecnista'), false);
$$;

/** Al terminar la labor, su tarea queda hecha por la persona y a esa hora */
create or replace function public.cerrar_tarea_de_labor(l public.labores_animales)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if l.tarea_id is null or l.fin is null then return; end if;
  update tareas_operarios set estado = 'completada' where id = l.tarea_id and estado <> 'completada';
  if found then
    update tareas_operarios set completada_por = l.operario_id, completada_en = l.fin where id = l.tarea_id;
  end if;
end;
$$;

/**
 * Empieza una labor, desde su tarea (p_tarea) o desde el formulario del galpón
 * (p_labor y p_lote). Desde el formulario se une sola a la tarea pendiente de esa
 * persona para esa labor, si la hay.
 */
create or replace function public.iniciar_labor(p_finca uuid, p_labor text default null, p_tarea uuid default null, p_lote uuid default null)
returns public.labores_animales language plpgsql security definer set search_path to 'public' as $$
declare
  yo uuid := auth.uid();
  hoy date := (now() at time zone 'America/Bogota')::date;
  t tareas_operarios;
  v_labor text := p_labor;
  v_inst uuid;
  v_lote uuid;
  v_lugar text;
  r labores_animales;
begin
  if yo is null or not es_miembro_finca(p_finca) then
    raise exception 'No haces parte de esta finca' using errcode = '42501';
  end if;

  if p_lote is not null then
    select instalacion_id, id, nombre into v_inst, v_lote, v_lugar from lotes_aves where id = p_lote and finca_id = p_finca;
    if not found then raise exception 'Ese galpón no es de esta finca' using errcode = '42501'; end if;
  end if;

  if p_tarea is not null then
    select * into t from tareas_operarios where id = p_tarea and finca_id = p_finca for update;
    if not found then raise exception 'La tarea ya no existe'; end if;
    if t.labor is null then raise exception 'Esta tarea no tiene hora de inicio y fin'; end if;
    if t.operario_id is not null and t.operario_id <> yo then
      raise exception 'Cada persona inicia sus propias labores' using errcode = '42501';
    end if;
    if t.estado = 'completada' then raise exception 'La tarea ya está hecha'; end if;
    v_labor := t.labor;
    v_inst := t.instalacion_id;
  elsif v_labor is not null then
    select * into t from tareas_operarios
     where finca_id = p_finca and operario_id = yo and labor = v_labor and estado <> 'completada' and fecha <= hoy
       and (instalacion_id = v_inst or instalacion_id is null)
     order by (instalacion_id is null), fecha desc, hora_inicio nulls last limit 1 for update;
  end if;
  if v_labor is null then raise exception 'Falta decir qué labor es'; end if;

  if v_inst is not null then
    select nombre into v_lugar from instalaciones where id = v_inst and finca_id = p_finca;
    if v_lote is null then
      select id into v_lote from lotes_aves
       where instalacion_id = v_inst and finca_id = p_finca and estado in ('activo', 'preparacion') order by fecha_inicio desc limit 1;
    end if;
  end if;

  begin
    insert into labores_animales (finca_id, tarea_id, labor, operario_id, persona, lugar, instalacion_id, lote_id, fecha, inicio)
    values (p_finca, t.id, v_labor, yo, (select full_name from profiles where id = yo), v_lugar, v_inst, v_lote, hoy, date_trunc('minute', now()))
    returning * into r;
  exception when unique_violation then
    raise exception 'Ya tienes una labor en curso: finalízala antes de iniciar otra' using errcode = 'P0001', hint = 'labor_en_curso';
  end;
  if t.id is not null then
    update tareas_operarios set estado = 'en_progreso' where id = t.id;
  end if;
  return r;
end;
$$;

/**
 * Termina la labor propia con la hora del servidor. Si quedó abierta de otro día,
 * la persona dice a qué hora terminó (p_fin).
 */
create or replace function public.finalizar_labor(p_id uuid, p_fin timestamptz default null)
returns public.labores_animales language plpgsql security definer set search_path to 'public' as $$
declare
  hoy date := (now() at time zone 'America/Bogota')::date;
  r labores_animales;
  v_fin timestamptz := date_trunc('minute', now());
  v_mano boolean := false;
begin
  select * into r from labores_animales where id = p_id for update;
  if not found or not es_miembro_finca(r.finca_id) then raise exception 'La labor ya no existe'; end if;
  if r.operario_id is distinct from auth.uid() then
    raise exception 'Cada persona finaliza sus propias labores' using errcode = '42501';
  end if;
  if r.fin is not null then return r; end if;
  if r.fecha < hoy then
    if p_fin is null then raise exception 'Escribe a qué hora terminó' using hint = 'falta_hora'; end if;
    v_fin := date_trunc('minute', p_fin);
    v_mano := true;
    if v_fin < r.inicio or v_fin > now() or v_fin > r.inicio + interval '24 hours' then
      raise exception 'La hora de fin debe ser después del inicio y no puede ser futura';
    end if;
  end if;
  update labores_animales set fin = v_fin, fin_a_mano = v_mano where id = p_id returning * into r;
  perform cerrar_tarea_de_labor(r);
  return r;
end;
$$;

/** El Administrador o el Zootecnista corrige las horas (y cierra la que quedó en curso) */
create or replace function public.corregir_labor(p_id uuid, p_inicio timestamptz, p_fin timestamptz)
returns public.labores_animales language plpgsql security definer set search_path to 'public' as $$
declare
  r labores_animales;
begin
  select * into r from labores_animales where id = p_id for update;
  if not found or not es_miembro_finca(r.finca_id) then raise exception 'La labor ya no existe'; end if;
  if not puede_corregir_labores(r.finca_id) then
    raise exception 'Solo el Administrador o el Zootecnista corrige las horas' using errcode = '42501';
  end if;
  if p_inicio is null or p_fin is null then raise exception 'Escribe la hora de inicio y la de fin'; end if;
  if p_fin < p_inicio or p_fin > now() or p_fin > p_inicio + interval '24 hours' then
    raise exception 'La hora de fin debe ser después del inicio y no puede ser futura';
  end if;
  update labores_animales
     set inicio = date_trunc('minute', p_inicio), fin = date_trunc('minute', p_fin),
         fecha = (p_inicio at time zone 'America/Bogota')::date,
         corregida_por = (select full_name from profiles where id = auth.uid()), corregida_en = now()
   where id = p_id returning * into r;
  perform cerrar_tarea_de_labor(r);
  return r;
end;
$$;

/** Anula una labor iniciada por error: la persona mientras va en curso; el que corrige, siempre */
create or replace function public.anular_labor(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  r labores_animales;
begin
  select * into r from labores_animales where id = p_id for update;
  if not found or not es_miembro_finca(r.finca_id) then raise exception 'La labor ya no existe'; end if;
  if not (puede_corregir_labores(r.finca_id) or (r.operario_id = auth.uid() and r.fin is null)) then
    raise exception 'Solo el Administrador o el Zootecnista puede anularla' using errcode = '42501';
  end if;
  delete from labores_animales where id = p_id;
  if r.tarea_id is not null then
    update tareas_operarios set estado = 'pendiente' where id = r.tarea_id and estado = 'en_progreso';
  end if;
end;
$$;

revoke execute on function public.cerrar_tarea_de_labor(public.labores_animales) from public, anon, authenticated;
revoke execute on function public.puede_corregir_labores(uuid) from public, anon;
revoke execute on function public.iniciar_labor(uuid, text, uuid, uuid) from public, anon;
revoke execute on function public.finalizar_labor(uuid, timestamptz) from public, anon;
revoke execute on function public.corregir_labor(uuid, timestamptz, timestamptz) from public, anon;
revoke execute on function public.anular_labor(uuid) from public, anon;
grant execute on function public.puede_corregir_labores(uuid), public.iniciar_labor(uuid, text, uuid, uuid),
  public.finalizar_labor(uuid, timestamptz), public.corregir_labor(uuid, timestamptz, timestamptz), public.anular_labor(uuid) to authenticated;
