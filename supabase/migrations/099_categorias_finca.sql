-- CB-11 (José, 3 dic 2026): cada finca crea sus propias categorías dentro de
-- "Rol de la finca" (Aseador, Vacunador…), con las pantallas que ve cada una.
-- Una persona con categoría tiene el rol Operario para todo lo demás: nunca ve
-- la plata (CB-27). El Dueño o el Administrador crean las categorías y las dan.

create table if not exists public.categorias_finca (
  id         uuid primary key default gen_random_uuid(),
  finca_id   uuid not null references public.fincas(id) on delete cascade,
  nombre     text not null check (length(trim(nombre)) between 1 and 40),
  -- Solo pantallas sin plata (lib/roles: SECCIONES_CATEGORIA)
  secciones  text[] not null default '{misTareas}'
    check (secciones <@ array['resumen','galpones','huevos','alimento','inventario','sanidad','historial','reportes','misTareas']::text[]),
  created_at timestamptz not null default now()
);
create unique index if not exists categorias_finca_nombre_unico on public.categorias_finca (finca_id, lower(trim(nombre)));

alter table public.categorias_finca enable row level security;
drop policy if exists "Miembros ven las categorías" on public.categorias_finca;
create policy "Miembros ven las categorías" on public.categorias_finca
  for select to authenticated using (es_miembro_finca(finca_id));
drop policy if exists "Administrador maneja las categorías" on public.categorias_finca;
create policy "Administrador maneja las categorías" on public.categorias_finca
  for all to authenticated using (es_administrador_finca(finca_id)) with check (es_administrador_finca(finca_id));
revoke all on public.categorias_finca from anon;

-- Una categoría con personas no se puede borrar sin pasarlas a otra (restrict)
alter table public.finca_miembros
  add column if not exists categoria_id uuid references public.categorias_finca(id) on delete restrict;
alter table public.invitaciones_finca
  add column if not exists categoria_id uuid references public.categorias_finca(id) on delete set null;

-- Cambiar a un rol de la lista quita la categoría
CREATE OR REPLACE FUNCTION public.cambiar_rol_miembro(p_finca uuid, p_perfil uuid, p_rol text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT es_administrador_finca(p_finca) THEN
    RAISE EXCEPTION 'Solo el administrador de la finca cambia los roles' USING HINT = 'sin_permiso';
  END IF;
  IF p_rol NOT IN ('administrador', 'asesor', 'zootecnista', 'operario', 'recolector', 'contador') THEN
    RAISE EXCEPTION 'Rol no válido';
  END IF;
  UPDATE finca_miembros SET rol = p_rol, categoria_id = NULL
   WHERE finca_id = p_finca AND perfil_id = p_perfil AND rol <> 'propietario';
END;
$function$;

-- Dar una categoría: la persona queda como Operario con las pantallas de la categoría
CREATE OR REPLACE FUNCTION public.asignar_categoria_miembro(p_finca uuid, p_perfil uuid, p_categoria uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT es_administrador_finca(p_finca) THEN
    RAISE EXCEPTION 'Solo el administrador de la finca cambia los roles' USING HINT = 'sin_permiso';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM categorias_finca WHERE id = p_categoria AND finca_id = p_finca) THEN
    RAISE EXCEPTION 'Esa categoría no es de esta finca';
  END IF;
  UPDATE finca_miembros SET rol = 'operario', categoria_id = p_categoria
   WHERE finca_id = p_finca AND perfil_id = p_perfil AND rol <> 'propietario';
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.asignar_categoria_miembro(uuid, uuid, uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.asignar_categoria_miembro(uuid, uuid, uuid) TO authenticated;

-- Las pantallas de quien entra, si tiene categoría (null si no tiene)
CREATE OR REPLACE FUNCTION public.mis_secciones_en_finca(finca uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT c.secciones FROM finca_miembros m JOIN categorias_finca c ON c.id = m.categoria_id
   WHERE m.finca_id = finca AND m.perfil_id = auth.uid();
$function$;
REVOKE EXECUTE ON FUNCTION public.mis_secciones_en_finca(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.mis_secciones_en_finca(uuid) TO authenticated;

-- Códigos con categoría
DROP FUNCTION IF EXISTS public.crear_codigo_finca(uuid, text, integer, integer);
CREATE OR REPLACE FUNCTION public.crear_codigo_finca(p_finca uuid, p_rol text, p_dias integer DEFAULT 7, p_usos integer DEFAULT NULL::integer, p_categoria uuid DEFAULT NULL)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_prefijo text;
  v_codigo text;
  i int;
BEGIN
  IF NOT es_administrador_finca(p_finca) THEN
    RAISE EXCEPTION 'Solo el administrador de la finca crea códigos' USING HINT = 'sin_permiso';
  END IF;
  IF p_categoria IS NOT NULL AND NOT EXISTS (SELECT 1 FROM categorias_finca WHERE id = p_categoria AND finca_id = p_finca) THEN
    RAISE EXCEPTION 'Esa categoría no es de esta finca';
  END IF;
  SELECT upper(substr(regexp_replace(translate(nombre, 'áéíóúÁÉÍÓÚñÑ', 'aeiouAEIOUnN'), '[^A-Za-z]', '', 'g') || 'FIN', 1, 3))
    INTO v_prefijo FROM fincas WHERE id = p_finca;
  LOOP
    v_codigo := v_prefijo || '-';
    FOR i IN 1..4 LOOP
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM invitaciones_finca WHERE codigo = v_codigo);
  END LOOP;
  INSERT INTO invitaciones_finca (codigo, finca_id, rol, vence, usos_max, categoria_id)
  VALUES (v_codigo, p_finca, CASE WHEN p_categoria IS NULL THEN p_rol ELSE 'operario' END,
          CASE WHEN p_dias IS NULL THEN NULL ELSE now() + make_interval(days => p_dias) END, p_usos, p_categoria);
  RETURN v_codigo;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.crear_codigo_finca(uuid, text, integer, integer, uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.crear_codigo_finca(uuid, text, integer, integer, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.usar_codigo_finca(p_codigo text)
 RETURNS TABLE(finca_id uuid, finca_nombre text, rol text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v invitaciones_finca%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia sesión para usar el código'; END IF;
  SELECT * INTO v FROM invitaciones_finca WHERE codigo = upper(trim(p_codigo)) FOR UPDATE;
  IF v.id IS NULL OR NOT v.activa OR (v.vence IS NOT NULL AND v.vence < now()) OR (v.usos_max IS NOT NULL AND v.usos >= v.usos_max) THEN
    RAISE EXCEPTION 'Ese código no existe, venció o ya se usó todas las veces. Pídele uno nuevo al administrador de la finca.' USING HINT = 'codigo_invalido';
  END IF;
  IF EXISTS (SELECT 1 FROM finca_miembros m WHERE m.finca_id = v.finca_id AND m.perfil_id = auth.uid()) THEN
    RAISE EXCEPTION 'Ya eres parte de esa finca' USING HINT = 'ya_miembro';
  END IF;
  INSERT INTO finca_miembros (finca_id, perfil_id, rol, categoria_id) VALUES (v.finca_id, auth.uid(), v.rol, v.categoria_id);
  UPDATE invitaciones_finca SET usos = usos + 1 WHERE id = v.id;
  RETURN QUERY SELECT f.id, f.nombre, v.rol FROM fincas f WHERE f.id = v.finca_id;
END;
$function$;

-- El nombre y las pantallas de la categoría de quien entra (para el menú y su perfil)
CREATE OR REPLACE FUNCTION public.mi_categoria_en_finca(finca uuid)
 RETURNS TABLE(nombre text, secciones text[]) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.nombre, c.secciones FROM finca_miembros m JOIN categorias_finca c ON c.id = m.categoria_id
   WHERE m.finca_id = finca AND m.perfil_id = auth.uid();
$function$;
REVOKE EXECUTE ON FUNCTION public.mi_categoria_en_finca(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.mi_categoria_en_finca(uuid) TO authenticated;
