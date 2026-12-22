-- CB-154 (21 dic 2026): el alimento anota quién lo registró, para el aviso «Completar el precio de…»
-- al Administrador y al Dueño. Los alimentos de antes quedan sin dato (no se inventa).
alter table tipos_alimento_aves add column if not exists registrado_por uuid default auth.uid();
