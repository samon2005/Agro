-- CB-90: el turno se repite cada semana en los días marcados (1 = lunes … 7 = domingo).
-- Vale desde su fecha (el inicio del trabajo de la persona) y, en término fijo, hasta
-- el fin del contrato. Los turnos de antes, con una sola fecha, quedan con null.
alter table public.turnos_operarios
  add column if not exists dias_semana smallint[];

alter table public.turnos_operarios
  drop constraint if exists turnos_dias_semana_validos;
alter table public.turnos_operarios
  add constraint turnos_dias_semana_validos
  check (dias_semana is null or (cardinality(dias_semana) between 1 and 7 and dias_semana <@ array[1,2,3,4,5,6,7]::smallint[]));

-- CB-93: solo la persona designada marca su tarea como hecha (o la vuelve a pendiente).
-- El Dueño y el Administrador ya no chulean las tareas de otros. Las tareas sin
-- designado (de antes) las sigue completando cualquiera del equipo. Al Finalizar una
-- labor, o al corregir su hora (CB-30), la tarea se cierra sola: eso sí se deja.
create or replace function public.trg_tarea_completada()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
begin
  if (new.estado = 'completada') is distinct from (old.estado = 'completada')
     and new.operario_id is not null
     and auth.uid() is not null
     and new.operario_id <> auth.uid()
     and coalesce(current_setting('agro.cierre_labor', true), '') <> 'on' then
    raise exception 'Solo la persona designada marca esta tarea como hecha' using errcode = '42501', hint = 'solo_designado';
  end if;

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
$function$;

create or replace function public.cerrar_tarea_de_labor(l labores_animales)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if l.tarea_id is null or l.fin is null then return; end if;
  -- La tarea la cierra la labor, no la persona que tocó el botón (CB-93)
  perform set_config('agro.cierre_labor', 'on', true);
  update tareas_operarios set estado = 'completada' where id = l.tarea_id and estado <> 'completada';
  if found then
    update tareas_operarios set completada_por = l.operario_id, completada_en = l.fin where id = l.tarea_id;
  end if;
  perform set_config('agro.cierre_labor', '', true);
end;
$function$;

-- CB-94 (cambia CB-66): el Administrador de la finca también la elimina, como el Dueño.
create or replace function public.puede_eliminar_finca(p_finca uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select exists (select 1 from fincas f where f.id = p_finca
    and (f.propietario_id = auth.uid() or es_administrador_finca(f.id) or (es_admin() and f.soporte_admin)));
$function$;

create or replace function public.eliminar_finca(p_finca uuid, p_nombre text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_nombre text;
begin
  if not puede_eliminar_finca(p_finca) then
    raise exception 'Solo el Dueño o el Administrador de la finca puede eliminarla' using hint = 'sin_permiso';
  end if;
  select nombre into v_nombre from fincas where id = p_finca;
  if trim(coalesce(p_nombre, '')) <> trim(v_nombre) then
    raise exception 'El nombre no coincide: no se eliminó' using hint = 'nombre_distinto';
  end if;
  delete from fincas where id = p_finca;
end;
$function$;

create or replace function public.admin_finca_a_eliminar(p_finca uuid)
 returns table(nombre text, miembros bigint, lotes bigint, registros bigint, ventas bigint)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  if not puede_eliminar_finca(p_finca) then
    raise exception 'Solo el Dueño o el Administrador de la finca puede eliminarla' using hint = 'sin_permiso';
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
$function$;
