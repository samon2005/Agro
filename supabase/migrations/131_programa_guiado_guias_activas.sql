-- CB-155 (21 dic 2026): el programa de alimentación se arma por pasos. La finca guarda qué guía
-- deja activa de cada línea (aunque todavía no tenga galpones) y quien lo completa puede ser el
-- Dueño, el Administrador o el Zootecnista (hasta ahora solo editaba la finca su propietario).
alter table fincas add column if not exists guias_activas uuid[] not null default '{}';

create or replace function public.guardar_programa_finca(p_finca uuid, p_lineas text[], p_activas uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(rol_en_finca(p_finca), '') not in ('propietario', 'administrador', 'zootecnista') and not es_administrador_finca(p_finca) then
    raise exception 'Solo el Dueño, el Administrador o el Zootecnista arman el programa de alimentación' using hint = 'sin_permiso';
  end if;
  update fincas
     set lineas_geneticas = coalesce(p_lineas, lineas_geneticas),
         guias_activas = coalesce(p_activas, guias_activas)
   where id = p_finca;
end $$;
revoke execute on function public.guardar_programa_finca(uuid, text[], uuid[]) from public, anon;
grant execute on function public.guardar_programa_finca(uuid, text[], uuid[]) to authenticated;
