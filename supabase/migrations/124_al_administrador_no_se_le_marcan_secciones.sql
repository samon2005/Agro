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
     and (p_secciones is null or rol not in ('propietario','administrador'));
  if not found then raise exception 'Al Dueño y al Administrador no se les quitan secciones'; end if;
end $$;
