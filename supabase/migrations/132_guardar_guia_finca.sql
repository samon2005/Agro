-- CB-163 y CB-164 (22 dic 2026): el lápiz del Banco de Guías guarda el nombre y las fases de una guía
-- propia de una sola vez, y «Desde un documento» crea la guía con las fases ya revisadas. Las guías que
-- salen de un documento (código «doc-…») llevan su propia tabla semanal: solo lo que dice el documento.
create or replace function public.guardar_guia_finca(p_finca uuid, p_linea uuid, p_base uuid, p_nombre text, p_fases jsonb)
returns uuid language plpgsql set search_path = public as $$
declare
  v_id uuid := p_linea;
  v_codigo text;
  v_nombre text := trim(coalesce(p_nombre, ''));
begin
  if coalesce(rol_en_finca(p_finca), '') not in ('propietario', 'administrador', 'zootecnista', 'asesor') then
    raise exception 'Tu perfil no puede cambiar las guías de la finca' using hint = 'sin_permiso';
  end if;
  if v_nombre = '' then raise exception 'Ponle un nombre a la guía' using hint = 'sin_nombre'; end if;
  if exists (select 1 from lineas_referencia where (finca_id = p_finca or finca_id is null) and especie = 'aves_ponedoras'
              and lower(trim(nombre)) = lower(v_nombre) and id is distinct from p_linea) then
    raise exception 'Ya hay una guía con ese nombre' using hint = 'nombre_repetido';
  end if;
  if v_id is null then
    insert into lineas_referencia (finca_id, codigo, nombre, especie, basada_en)
    values (p_finca, 'doc-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10), v_nombre, 'aves_ponedoras', p_base)
    returning id, codigo into v_id, v_codigo;
  else
    update lineas_referencia set nombre = v_nombre where id = v_id and finca_id = p_finca returning codigo into v_codigo;
    if not found then raise exception 'Solo se editan las guías de la finca' using hint = 'sin_permiso'; end if;
  end if;
  if v_codigo like 'doc-%' then delete from referencia_semanal where linea_id = v_id; end if;
  perform guardar_fases_alimento(v_id, p_fases);
  if v_codigo like 'doc-%' then
    insert into referencia_semanal (linea_id, semana, peso_ave_min_g, peso_ave_max_g)
    select distinct on (s) v_id, s, peso, peso
      from (select coalesce((f->>'hasta_semana')::integer, (f->>'desde_semana')::integer) as s,
                   (f->>'peso_ave_g')::numeric as peso, (f->>'orden')::integer as orden
              from jsonb_array_elements(coalesce(p_fases, '[]'::jsonb)) as f) x
     where s is not null and peso is not null
     order by s, orden desc
    on conflict (linea_id, semana) do update set peso_ave_min_g = excluded.peso_ave_min_g, peso_ave_max_g = excluded.peso_ave_max_g;
  end if;
  return v_id;
end $$;
revoke execute on function public.guardar_guia_finca(uuid, uuid, uuid, text, jsonb) from public, anon;
grant execute on function public.guardar_guia_finca(uuid, uuid, uuid, text, jsonb) to authenticated;
