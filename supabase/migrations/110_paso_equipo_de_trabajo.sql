-- CB-67: el paso 4 del registro de la finca es el equipo de trabajo (las personas),
-- no las máquinas. Queda hecho con una persona, además del Dueño, que ya entró a la app.
create or replace function public.finca_con_equipo_de_trabajo(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select es_miembro_finca(p_finca) and exists (
    select 1 from finca_miembros m
      join fincas f on f.id = m.finca_id
      join auth.users u on u.id = m.perfil_id
     where m.finca_id = p_finca
       and m.rol <> 'propietario' and m.perfil_id is distinct from f.propietario_id
       and u.last_sign_in_at is not null);
$$;
revoke execute on function public.finca_con_equipo_de_trabajo(uuid) from anon, public;
grant execute on function public.finca_con_equipo_de_trabajo(uuid) to authenticated;

-- Igual que en la 106, con las personas en vez de equipos_aves. Las fincas que ya
-- tenían registro_completo_en no cambian.
create or replace function public.registro_finca_completo(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from fincas f where f.id = p_finca
      and (nullif(trim(f.municipio), '') is not null or nullif(trim(f.departamento), '') is not null or (f.latitud is not null and f.longitud is not null)))
    and exists (select 1 from instalaciones i where i.finca_id = p_finca and i.especie = 'aves_ponedoras')
    and exists (select 1 from tipos_alimento_aves t where t.finca_id = p_finca and t.activo)
    and exists (select 1 from lotes_aves l where l.finca_id = p_finca)
    and finca_con_equipo_de_trabajo(p_finca);
$$;
revoke execute on function public.registro_finca_completo(uuid) from anon, authenticated, public;
