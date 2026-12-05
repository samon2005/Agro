-- CB-28, CB-29, CB-31 y CB-33 (José, 3 dic 2026)

-- CB-28: cada cuánto viene el veterinario (opcional)
alter table public.veterinarios add column if not exists frecuencia_cantidad integer check (frecuencia_cantidad > 0);
alter table public.veterinarios add column if not exists frecuencia_unidad text check (frecuencia_unidad in ('dias','semanas','meses'));

-- CB-33: cada cuántos días se pesa el lote (opcional)
alter table public.lotes_aves add column if not exists frecuencia_pesaje_dias integer check (frecuencia_pesaje_dias > 0);

-- CB-31: los pesos de cada ave pesada; de ahí salen promedio, mínimo, máximo y uniformidad
alter table public.pesos_lote_aves add column if not exists pesos_g numeric[];

-- CB-29 y CB-33: lo que se programa a futuro y sale en el Calendario (CB-32)
create table if not exists public.actividades_programadas (
  id             uuid primary key default gen_random_uuid(),
  finca_id       uuid not null references public.fincas(id) on delete cascade,
  lote_id        uuid references public.lotes_aves(id) on delete cascade,
  tipo           text not null check (tipo in ('visita_veterinario','pesaje')),
  fecha          date not null,
  veterinario_id uuid references public.veterinarios(id) on delete cascade,
  nota           text,
  -- Se marca hecha cuando se registra (el pesaje de ese lote) o a mano
  hecha          boolean not null default false,
  creado_por     uuid references public.profiles(id) default auth.uid(),
  created_at     timestamptz not null default now()
);
create index if not exists actividades_programadas_finca_fecha on public.actividades_programadas (finca_id, fecha);

alter table public.actividades_programadas enable row level security;
drop policy if exists actividades_programadas_miembros on public.actividades_programadas;
create policy actividades_programadas_miembros on public.actividades_programadas for all to authenticated
  using (es_miembro_finca(finca_id)) with check (es_miembro_finca(finca_id));
revoke all on public.actividades_programadas from anon;
