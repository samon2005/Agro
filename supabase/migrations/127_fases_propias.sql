-- Programas propios de la finca: etapas con el nombre que usen (pre-inicio, etc.)
-- y los gramos por ave de cada fase.

ALTER TABLE fases_alimento DROP CONSTRAINT IF EXISTS fases_alimento_categoria_check;
ALTER TABLE fases_alimento ADD CONSTRAINT fases_alimento_categoria_check CHECK (char_length(categoria) BETWEEN 1 AND 40);
ALTER TABLE tipos_alimento_aves DROP CONSTRAINT IF EXISTS tipos_alimento_aves_tipo_alimento_categoria_check;
ALTER TABLE tipos_alimento_aves ADD CONSTRAINT tipos_alimento_aves_tipo_alimento_categoria_check
  CHECK (tipo_alimento_categoria IS NULL OR char_length(tipo_alimento_categoria) BETWEEN 1 AND 40);

ALTER TABLE fases_alimento ADD COLUMN IF NOT EXISTS consumo_g numeric(5,1) CHECK (consumo_g IS NULL OR consumo_g > 0);

-- Al guardar las fases, los gramos de cada una pasan a la tabla semanal de la
-- copia: así los usan las sugerencias y comparaciones que ya leen esa tabla.
CREATE OR REPLACE FUNCTION guardar_fases_alimento(p_linea uuid, p_fases jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM lineas_referencia l WHERE l.id = p_linea AND l.finca_id IS NOT NULL AND es_miembro_finca(l.finca_id)) THEN
    RAISE EXCEPTION 'Solo se pueden ajustar las copias de la finca' USING HINT = 'sin_permiso';
  END IF;
  DELETE FROM fases_alimento WHERE linea_id = p_linea;
  INSERT INTO fases_alimento (linea_id, orden, nombre, categoria, desde_semana, hasta_semana, peso_cambio_g, postura_min, bajo_pico, notas, consumo_g)
  SELECT p_linea, (f->>'orden')::integer, f->>'nombre', f->>'categoria',
         (f->>'desde_semana')::integer, (f->>'hasta_semana')::integer, (f->>'peso_cambio_g')::numeric,
         (f->>'postura_min')::numeric, (f->>'bajo_pico')::numeric, NULLIF(f->>'notas', ''), (f->>'consumo_g')::numeric
    FROM jsonb_array_elements(COALESCE(p_fases, '[]'::jsonb)) AS f;

  INSERT INTO referencia_semanal (linea_id, semana, consumo_min_g, consumo_max_g)
  SELECT DISTINCT ON (s) p_linea, s, f.consumo_g, f.consumo_g
    FROM fases_alimento f, generate_series(f.desde_semana, COALESCE(f.hasta_semana, 120)) AS s
   WHERE f.linea_id = p_linea AND f.consumo_g IS NOT NULL AND f.desde_semana IS NOT NULL
   ORDER BY s, f.orden DESC
  ON CONFLICT (linea_id, semana) DO UPDATE SET consumo_min_g = EXCLUDED.consumo_min_g, consumo_max_g = EXCLUDED.consumo_max_g;
END;
$$;

CREATE OR REPLACE FUNCTION copiar_referencia(p_linea uuid, p_finca uuid, p_nombre text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  origen lineas_referencia%ROWTYPE;
  nueva uuid;
BEGIN
  IF NOT es_miembro_finca(p_finca) THEN
    RAISE EXCEPTION 'No perteneces a esta finca' USING HINT = 'sin_permiso';
  END IF;
  SELECT * INTO origen FROM lineas_referencia WHERE id = p_linea;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La referencia no existe' USING HINT = 'sin_referencia';
  END IF;

  INSERT INTO lineas_referencia (finca_id, codigo, nombre, especie, fuente, url, notas, basada_en)
  VALUES (p_finca, origen.codigo || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6),
          COALESCE(NULLIF(trim(p_nombre), ''), origen.nombre || ' (finca)'),
          origen.especie, origen.fuente, origen.url, origen.notas, origen.id)
  RETURNING id INTO nueva;

  INSERT INTO referencia_semanal (linea_id, semana, postura_min, postura_max, mortalidad_acum_pct, peso_ave_min_g, peso_ave_max_g,
                                  consumo_min_g, consumo_max_g, peso_huevo_min_g, peso_huevo_max_g)
  SELECT nueva, semana, postura_min, postura_max, mortalidad_acum_pct, peso_ave_min_g, peso_ave_max_g,
         consumo_min_g, consumo_max_g, peso_huevo_min_g, peso_huevo_max_g
    FROM referencia_semanal WHERE linea_id = p_linea;

  INSERT INTO fases_alimento (linea_id, orden, nombre, categoria, desde_semana, hasta_semana, peso_cambio_g, postura_min, bajo_pico, notas, consumo_g)
  SELECT nueva, orden, nombre, categoria, desde_semana, hasta_semana, peso_cambio_g, postura_min, bajo_pico, notas, consumo_g
    FROM fases_alimento WHERE linea_id = p_linea;
  RETURN nueva;
END;
$$;
