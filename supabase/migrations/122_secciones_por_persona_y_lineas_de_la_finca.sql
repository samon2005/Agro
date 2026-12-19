alter table fincas add column if not exists lineas_geneticas text[];
alter table finca_miembros add column if not exists secciones text[];

create or replace function public.asignar_secciones_miembro(p_finca uuid, p_perfil uuid, p_secciones text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_administrador_finca(p_finca) then
    raise exception 'Solo el administrador de la finca cambia las secciones' using hint = 'sin_permiso';
  end if;
  if p_secciones is not null and not p_secciones <@ array['resumen','galpones','huevos','alimento','inventario','sanidad','historial','reportes','ventas','finanzas','nomina','misTareas'] then
    raise exception 'Sección no válida';
  end if;
  update finca_miembros set secciones = p_secciones
   where finca_id = p_finca and perfil_id = p_perfil
     and perfil_id is distinct from (select propietario_id from fincas where id = p_finca);
  if not found then raise exception 'Esa persona no se puede cambiar'; end if;
end $$;
revoke execute on function public.asignar_secciones_miembro(uuid, uuid, text[]) from public, anon;
grant execute on function public.asignar_secciones_miembro(uuid, uuid, text[]) to authenticated;

-- Si el administrador le marcó las secciones a la persona, la plata sigue esa marca; si no, su rol
create or replace function public.puede_ver_dinero(finca uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select secciones && array['finanzas','ventas','nomina'] from finca_miembros where finca_id = finca and perfil_id = auth.uid() and secciones is not null),
    rol_en_finca(finca) in ('propietario', 'administrador', 'asesor', 'contador'),
    false);
$$;
