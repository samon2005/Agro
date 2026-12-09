-- CB-79: el paso 4 cuenta a quien entró a ESTA finca, no a quien ya tenía cuenta.
-- Antes bastaba con haber entrado a la app alguna vez (auth.users.last_sign_in_at),
-- y una cuenta que venía de otra finca dejaba el paso hecho apenas se agregaba.
alter table public.finca_miembros add column if not exists entro_en timestamptz;

-- Las de antes: si la persona solo está en esta finca y ya entró a la app, entró aquí.
-- Si está en varias, se marca la próxima vez que abra esta finca.
update public.finca_miembros m set entro_en = u.last_sign_in_at
  from auth.users u
 where u.id = m.perfil_id and m.entro_en is null and u.last_sign_in_at is not null
   and (select count(*) from public.finca_miembros o where o.perfil_id = m.perfil_id) = 1;

-- La app la llama cada vez que alguien abre una finca; solo marca la primera vez
create or replace function public.marcar_ingreso_finca(p_finca uuid)
returns void language sql volatile security definer set search_path to 'public' as $$
  update finca_miembros set entro_en = now()
   where finca_id = p_finca and perfil_id = auth.uid() and entro_en is null;
$$;
revoke execute on function public.marcar_ingreso_finca(uuid) from anon, public;
grant execute on function public.marcar_ingreso_finca(uuid) to authenticated;

create or replace function public.finca_con_equipo_de_trabajo(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select es_miembro_finca(p_finca) and exists (
    select 1 from finca_miembros m join fincas f on f.id = m.finca_id
     where m.finca_id = p_finca
       and m.rol <> 'propietario' and m.perfil_id is distinct from f.propietario_id
       and m.entro_en is not null);
$$;

-- CB-68: el paso 1 pide el departamento y el municipio (las coordenadas son opcionales)
create or replace function public.registro_finca_completo(p_finca uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from fincas f where f.id = p_finca
      and nullif(trim(f.municipio), '') is not null and nullif(trim(f.departamento), '') is not null)
    and exists (select 1 from instalaciones i where i.finca_id = p_finca and i.especie = 'aves_ponedoras')
    and exists (select 1 from tipos_alimento_aves t where t.finca_id = p_finca and t.activo)
    and exists (select 1 from lotes_aves l where l.finca_id = p_finca)
    and finca_con_equipo_de_trabajo(p_finca);
$$;
revoke execute on function public.registro_finca_completo(uuid) from anon, authenticated, public;
