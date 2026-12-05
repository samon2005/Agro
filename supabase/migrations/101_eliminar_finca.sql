-- CB-07 (José, 3 dic 2026): solo la cuenta administradora de la plataforma
-- elimina fincas (las que le dieron a cargo, 078), escribiendo el nombre para
-- confirmar. Se borra para siempre: todo lo que cuelga de la finca se va en
-- cascada. Ni el Dueño ni el Administrador de finca pueden: la base no los deja
-- (fincas no tiene regla de borrado para ellos y esta función pide es_admin()).

-- Lo que se pierde, para mostrarlo antes de borrar
CREATE OR REPLACE FUNCTION public.admin_finca_a_eliminar(p_finca uuid)
 RETURNS TABLE(nombre text, miembros bigint, lotes bigint, registros bigint, ventas bigint)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT es_admin() THEN
    RAISE EXCEPTION 'Solo la cuenta administradora de la plataforma elimina fincas' USING HINT = 'sin_permiso';
  END IF;
  RETURN QUERY
  SELECT f.nombre,
    (SELECT count(*) FROM finca_miembros m WHERE m.finca_id = f.id),
    (SELECT count(*) FROM lotes_aves l WHERE l.finca_id = f.id)
      + (SELECT count(*) FROM lotes_pollo l WHERE l.finca_id = f.id)
      + (SELECT count(*) FROM lotes_cerdos l WHERE l.finca_id = f.id),
    (SELECT count(*) FROM produccion_diaria_aves x WHERE x.finca_id = f.id),
    (SELECT count(*) FROM ventas_huevos_aves v WHERE v.finca_id = f.id)
      + (SELECT count(*) FROM ventas_pollo v WHERE v.finca_id = f.id)
      + (SELECT count(*) FROM ventas_cerdos v WHERE v.finca_id = f.id)
      + (SELECT count(*) FROM ventas_aves_lote v WHERE v.finca_id = f.id)
  FROM fincas f WHERE f.id = p_finca AND f.soporte_admin;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_finca_a_eliminar(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_finca_a_eliminar(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.eliminar_finca(p_finca uuid, p_nombre text)
 RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_nombre text;
BEGIN
  IF NOT es_admin() THEN
    RAISE EXCEPTION 'Solo la cuenta administradora de la plataforma elimina fincas' USING HINT = 'sin_permiso';
  END IF;
  SELECT nombre INTO v_nombre FROM fincas WHERE id = p_finca AND soporte_admin;
  IF v_nombre IS NULL THEN
    RAISE EXCEPTION 'Esa finca no está a tu cargo';
  END IF;
  IF trim(coalesce(p_nombre, '')) <> trim(v_nombre) THEN
    RAISE EXCEPTION 'El nombre no coincide: no se eliminó' USING HINT = 'nombre_distinto';
  END IF;
  DELETE FROM fincas WHERE id = p_finca;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.eliminar_finca(uuid, text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.eliminar_finca(uuid, text) TO authenticated;

-- El Dueño ya no borra su finca directo (antes podía desde Datos de la finca)
DROP POLICY IF EXISTS "Propietario elimina finca" ON public.fincas;
