-- CB-98: la guía Lohmann Brown-Classic con consumo desde la semana 1.
--
-- La guía que había (Performance Data, jaula, 08.21) solo trae el consumo de
-- postura (115–125 g/ave/día desde la semana 19). El consumo de levante, semana
-- por semana, sale de la tabla 9 ("Average Feed Consumption of different
-- LOHMANN Breeds", columna LB-CLASSIC) de la Management Guide Alternative
-- Systems de Lohmann Tierzucht (edición 04/18, página 24). No se calcula nada:
-- son los valores de la tabla, con mínimo = máximo.
--
-- Se actualiza la guía general en su lugar (los lotes, plantillas y fases que
-- ya la usan pasan a la completa sin moverlos) y antes se guarda una copia
-- exacta de cómo estaba, como respaldo. El nombre del respaldo no empieza por
-- "Lohmann Brown", así que la app no lo propone sola para un lote nuevo.

-- 1. Respaldo de la guía anterior (con su tabla y sus fases)
INSERT INTO lineas_referencia (finca_id, codigo, nombre, especie, fuente, url, notas)
SELECT NULL, 'lohmann-brown-classic-jaula-2021',
       'Respaldo · Lohmann Brown-Classic (guía anterior, sin consumo en levante)',
       especie, fuente, url,
       'Guía anterior a CB-98, sin cambios. Sin consumo de la semana 1 a la 18. ' || coalesce(notas, '')
  FROM lineas_referencia
 WHERE codigo = 'lohmann-brown-classic' AND finca_id IS NULL
ON CONFLICT DO NOTHING;

INSERT INTO referencia_semanal (linea_id, semana, postura_min, postura_max, mortalidad_acum_pct, peso_ave_min_g, peso_ave_max_g, consumo_min_g, consumo_max_g, peso_huevo_min_g, peso_huevo_max_g)
SELECT r.id, s.semana, s.postura_min, s.postura_max, s.mortalidad_acum_pct, s.peso_ave_min_g, s.peso_ave_max_g, s.consumo_min_g, s.consumo_max_g, s.peso_huevo_min_g, s.peso_huevo_max_g
  FROM lineas_referencia o
  JOIN referencia_semanal s ON s.linea_id = o.id
  JOIN lineas_referencia r ON r.codigo = 'lohmann-brown-classic-jaula-2021' AND r.finca_id IS NULL
 WHERE o.codigo = 'lohmann-brown-classic' AND o.finca_id IS NULL
ON CONFLICT DO NOTHING;

INSERT INTO fases_alimento (linea_id, orden, nombre, categoria, desde_semana, hasta_semana, peso_cambio_g, postura_min, bajo_pico, notas)
SELECT r.id, f.orden, f.nombre, f.categoria, f.desde_semana, f.hasta_semana, f.peso_cambio_g, f.postura_min, f.bajo_pico, f.notas
  FROM lineas_referencia o
  JOIN fases_alimento f ON f.linea_id = o.id
  JOIN lineas_referencia r ON r.codigo = 'lohmann-brown-classic-jaula-2021' AND r.finca_id IS NULL
 WHERE o.codigo = 'lohmann-brown-classic' AND o.finca_id IS NULL
ON CONFLICT DO NOTHING;

-- 2. Consumo de levante, semana 1 a 19 (tabla 9, LB-CLASSIC)
UPDATE referencia_semanal s
   SET consumo_min_g = d.g, consumo_max_g = d.g
  FROM lineas_referencia l,
       (VALUES (1, 11), (2, 17), (3, 22), (4, 28), (5, 35), (6, 41), (7, 47), (8, 51), (9, 55), (10, 58),
               (11, 60), (12, 64), (13, 65), (14, 68), (15, 70), (16, 71), (17, 72), (18, 75), (19, 81)) AS d(semana, g)
 WHERE l.codigo = 'lohmann-brown-classic' AND l.finca_id IS NULL
   AND s.linea_id = l.id AND s.semana = d.semana;

-- 3. Fuente y notas de la guía completa
UPDATE lineas_referencia
   SET fuente = 'Lohmann Brown-Classic (Lohmann Breeders / Lohmann Tierzucht). Postura, peso del ave, peso del huevo, mortalidad y consumo de postura: Cage Systems — Management Guide, Performance Data (08.21_V01-21). Consumo de levante, semanas 1 a 19: Management Guide Alternative Systems (04/18), tabla 9, columna LB-CLASSIC.',
       notas  = 'Guía completa (CB-98): trae consumo y peso todas las semanas, de la 1 a la 100. Levante (1–19): consumo promedio por semana, tal como lo publica la tabla 9; la guía aclara que se da a voluntad y que es una referencia. Postura (20–100): la guía da el consumo como rango de la fase (115–125 g/ave/día), no por semana. Postura por gallina viva (H.D.) y peso del huevo de la semana. La mortalidad acumulada se deriva del cociente postura por gallina alojada ÷ por gallina viva (suavizada con el máximo acumulado). La guía anterior queda como "Respaldo · Lohmann Brown-Classic".'
 WHERE codigo = 'lohmann-brown-classic' AND finca_id IS NULL;
