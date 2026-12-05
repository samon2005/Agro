-- CB-34 (José, 3 dic 2026): energía metabolizable del alimento, en kcal por kg (opcional)
alter table public.tipos_alimento_aves add column if not exists energia_metabolizable_kcal numeric(7,1) check (energia_metabolizable_kcal > 0);
