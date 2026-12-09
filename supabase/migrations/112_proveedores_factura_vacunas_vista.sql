-- CB-69: los proveedores de la finca, con uno predeterminado para las entradas de alimento.
-- No es dinero: lo ven y lo usan todos los que registran entradas.
create table if not exists public.proveedores_finca (
  id uuid primary key default gen_random_uuid(),
  finca_id uuid not null references public.fincas(id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  predeterminado boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists proveedores_finca_nombre on public.proveedores_finca (finca_id, lower(trim(nombre)));
create unique index if not exists proveedores_finca_uno_predeterminado on public.proveedores_finca (finca_id) where predeterminado;
alter table public.proveedores_finca enable row level security;
create policy "Miembros ven proveedores" on public.proveedores_finca for select using (es_miembro_finca(finca_id));
create policy "Miembros agregan proveedores" on public.proveedores_finca for insert with check (es_miembro_finca(finca_id));
create policy "Miembros cambian proveedores" on public.proveedores_finca for update using (es_miembro_finca(finca_id)) with check (es_miembro_finca(finca_id));
create policy "Miembros borran proveedores" on public.proveedores_finca for delete using (es_miembro_finca(finca_id));

-- Los que ya se habían escrito en las entradas pasan a la lista
insert into public.proveedores_finca (finca_id, nombre)
select distinct on (finca_id, lower(trim(proveedor))) finca_id, trim(proveedor)
  from public.entradas_alimento_aves where nullif(trim(proveedor), '') is not null
on conflict do nothing;

-- Deja un solo predeterminado por finca (o ninguno)
create or replace function public.proveedor_predeterminado(p_finca uuid, p_nombre text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not es_miembro_finca(p_finca) then raise exception 'Sin permiso' using errcode = '42501'; end if;
  update proveedores_finca set predeterminado = false where finca_id = p_finca and predeterminado;
  if nullif(trim(p_nombre), '') is not null then
    insert into proveedores_finca (finca_id, nombre, predeterminado) values (p_finca, trim(p_nombre), true)
    on conflict (finca_id, lower(trim(nombre))) do update set predeterminado = true;
  end if;
end $$;
revoke execute on function public.proveedor_predeterminado(uuid, text) from anon, public;
grant execute on function public.proveedor_predeterminado(uuid, text) to authenticated;

-- CB-70: número de factura de la entrada, opcional (uno o varios, separados por coma)
alter table public.entradas_alimento_aves add column if not exists factura text;

-- CB-74: la lista ordenada de vacunas de la finca y su esquema de vacunación.
-- en_esquema = las aves de la finca deben tenerla; semana_vida es opcional.
create table if not exists public.vacunas_finca (
  id uuid primary key default gen_random_uuid(),
  finca_id uuid not null references public.fincas(id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  orden int not null default 0,
  en_esquema boolean not null default false,
  semana_vida int check (semana_vida is null or semana_vida between 0 and 120),
  created_at timestamptz not null default now()
);
create unique index if not exists vacunas_finca_nombre on public.vacunas_finca (finca_id, lower(trim(nombre)));
alter table public.vacunas_finca enable row level security;
create policy "Miembros ven vacunas de la finca" on public.vacunas_finca for select using (es_miembro_finca(finca_id));
-- La definen el Zootecnista, el Administrador (y el Dueño) y el Asesor
create policy "Definen el esquema" on public.vacunas_finca for all
  using (coalesce(rol_en_finca(finca_id) in ('propietario', 'administrador', 'zootecnista', 'asesor'), false))
  with check (coalesce(rol_en_finca(finca_id) in ('propietario', 'administrador', 'zootecnista', 'asesor'), false));

-- CB-75: el Dueño elige si solo ve resultados. Es su vista, no quita permisos.
alter table public.finca_miembros add column if not exists solo_resultados boolean not null default false;
create or replace function public.cambiar_vista_dueno(p_finca uuid, p_solo boolean)
returns void language sql volatile security definer set search_path to 'public' as $$
  update finca_miembros m set solo_resultados = p_solo
    from fincas f
   where f.id = m.finca_id and m.finca_id = p_finca and m.perfil_id = auth.uid() and f.propietario_id = auth.uid();
$$;
revoke execute on function public.cambiar_vista_dueno(uuid, boolean) from anon, public;
grant execute on function public.cambiar_vista_dueno(uuid, boolean) to authenticated;
