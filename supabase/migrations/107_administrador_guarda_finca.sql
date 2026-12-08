-- El Administrador de finca también guarda los datos de la finca (7 dic 2026).
-- Antes solo el Dueño (propietario_id) y la cuenta de la plataforma: al Administrador
-- la base no le cambiaba nada y la app decía que sí.
drop policy if exists "Administrador de finca edita finca" on public.fincas;
create policy "Administrador de finca edita finca" on public.fincas
  for update to authenticated
  using (es_administrador_finca(id))
  with check (es_administrador_finca(id));

-- Las políticas se suman, así que lo que nadie puede tocar se cuida aquí:
--   · el Dueño no pasa la finca a otro (igual que antes);
--   · la plataforma no cambia soporte_admin (igual que antes);
--   · el Administrador solo cambia los datos que muestra la app.
-- Las funciones security definer (marcar_registro_completo) no pasan por esta revisión.
create or replace function public.proteger_datos_finca()
returns trigger language plpgsql set search_path to 'public' as $$
declare
  editables constant text[] := array[
    'municipio', 'departamento', 'hectareas', 'area_valor', 'area_unidad', 'latitud', 'longitud',
    'altitud_msnm', 'velocidad_viento_kmh', 'clima_predominante', 'temperatura_promedio_ext',
    'tipo_produccion', 'config_aves', 'config_cerdos', 'etapas_cerdos', 'tallas_destete', 'dias_vacio_sanitario',
    'precio_huevo_c', 'precio_huevo_b', 'precio_huevo_a', 'precio_huevo_aa', 'precio_huevo_aaa', 'precio_huevo_jumbo'];
begin
  if current_user <> 'authenticated' then return new; end if;

  if es_admin() and old.soporte_admin then
    if new.soporte_admin is distinct from old.soporte_admin then
      raise exception 'No se puede cambiar el soporte de la finca' using errcode = '42501', hint = 'sin_permiso';
    end if;
    return new;
  end if;

  if old.propietario_id = auth.uid() then
    if new.propietario_id is distinct from old.propietario_id then
      raise exception 'No se puede cambiar el Dueño de la finca' using errcode = '42501', hint = 'sin_permiso';
    end if;
    return new;
  end if;

  if (to_jsonb(new) - editables) is distinct from (to_jsonb(old) - editables) then
    raise exception 'El Administrador no puede cambiar ese dato de la finca' using errcode = '42501', hint = 'sin_permiso';
  end if;
  return new;
end;
$$;
revoke execute on function public.proteger_datos_finca() from public, anon, authenticated;

drop trigger if exists proteger_datos_finca on public.fincas;
create trigger proteger_datos_finca before update on public.fincas
  for each row execute function public.proteger_datos_finca();
