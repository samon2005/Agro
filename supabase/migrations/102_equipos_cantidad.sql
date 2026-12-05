-- CB-25 (José, 3 dic 2026): el registro de un equipo pide la cantidad
-- (ej: 4 ventiladores iguales en un solo registro).
alter table public.equipos_aves add column if not exists cantidad integer not null default 1 check (cantidad > 0);
