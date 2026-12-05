-- CB-22 (José, 3 dic 2026): Nómina con botón Pagar (pagos parciales, como los
-- pagos de las ventas de huevo) y la fecha en que termina un contrato a término fijo.

alter table public.profiles add column if not exists fecha_fin_contrato date;

-- Cada pago a una persona del equipo, por el periodo que se le liquida
create table if not exists public.pagos_nomina (
  id          uuid primary key default gen_random_uuid(),
  finca_id    uuid not null references public.fincas(id) on delete cascade,
  perfil_id   uuid not null references public.profiles(id) on delete cascade,
  desde       date not null,
  hasta       date not null,
  fecha       date not null default current_date,
  monto       numeric(14,2) not null check (monto >= 0),
  -- Marcado como pago completo del periodo: ya no queda saldo
  completo    boolean not null default false,
  nota        text,
  registrado_por uuid references public.profiles(id) default auth.uid(),
  created_at  timestamptz not null default now(),
  check (hasta >= desde)
);
create index if not exists pagos_nomina_finca_perfil on public.pagos_nomina (finca_id, perfil_id, desde, hasta);

-- La plata del equipo: la ven y la anotan solo quienes ven la plata (091)
alter table public.pagos_nomina enable row level security;
drop policy if exists "Ven y anotan los pagos quienes ven la plata" on public.pagos_nomina;
create policy "Ven y anotan los pagos quienes ven la plata" on public.pagos_nomina
  for all to authenticated using (puede_ver_dinero(finca_id)) with check (puede_ver_dinero(finca_id));
revoke all on public.pagos_nomina from anon;
