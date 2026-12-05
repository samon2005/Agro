-- CB-15 (José, 3 dic 2026): las aves del lote son las vivas al ingreso
-- (contadas − muertas en el transporte). Con ellas se calcula la densidad y
-- arranca la postura. Se guarda aparte cuántas se contaron para poder editar.
-- Los lotes anteriores quedan con null: su aves_iniciales sigue siendo lo que
-- se contó hasta que alguien edite sus datos.
alter table public.lotes_aves add column if not exists aves_contadas integer;
