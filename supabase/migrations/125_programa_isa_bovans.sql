-- CB-138: ISA Brown y Bovans Brown tenían guía de consumo pero no programa de alimentación,
-- así que en Registrar aves no salía el recuadro del alimento indicado.
-- ISA Brown: tabla «Feeding Program for ISA Brown in rearing at 20 °C» y recomendaciones de
-- postura de la ISA Brown Layer Management Guide 2011 (Hendrix Genetics / ISA).
-- Bovans Brown: no se encontró su guía de nutrición; toma las fases de ISA Brown (misma casa)
-- y lo dice en la nota de cada fase, para confirmarlo.
INSERT INTO fases_alimento (linea_id, orden, nombre, categoria, desde_semana, hasta_semana, peso_cambio_g, postura_min, bajo_pico, notas)
SELECT l.id, f.orden, f.nombre, f.categoria, f.desde, f.hasta, f.peso, f.postura_min, f.bajo_pico,
  CASE WHEN l.codigo = 'bovans-brown' THEN 'Fase tomada del programa de ISA Brown (misma casa genética): confírmala con tu proveedor. ' || f.notas ELSE f.notas END
FROM lineas_referencia l CROSS JOIN (VALUES
  (1, 'Iniciación (Starter)',      'iniciacion',   1,   4, 300::numeric, NULL::numeric, NULL::numeric, 'Del día 1 hasta unos 300 g de peso.'),
  (2, 'Crecimiento (Grower)',      'crecimiento',  5,  10, 850, NULL, NULL, 'De 300 a 850 g de peso.'),
  (3, 'Desarrollo (Pullet)',       'desarrollo',  11,  16, NULL, NULL, NULL, 'Desde 850 g.'),
  (4, 'Pre-postura (Pre-lay)',     'prepostura',  17,  17, NULL, NULL, NULL, 'Desde el traslado y hasta el 2 % de postura.'),
  (5, 'Postura fase 1',            'postura',     18,  28, NULL, NULL, NULL, 'Del 2 % de postura a la semana 28.'),
  (6, 'Postura fase 2',            'postura',     29,  50, NULL, NULL, NULL, 'Semanas 28 a 50.'),
  (7, 'Postura fase 3',            'postura',     51, 120, NULL, NULL, NULL, 'De la semana 50 al final.')
) AS f(orden, nombre, categoria, desde, hasta, peso, postura_min, bajo_pico, notas)
WHERE l.finca_id IS NULL AND l.codigo IN ('isa-brown', 'bovans-brown')
  AND NOT EXISTS (SELECT 1 FROM fases_alimento x WHERE x.linea_id = l.id);
