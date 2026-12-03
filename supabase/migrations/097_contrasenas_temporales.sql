-- Contraseña temporal de cada persona del equipo (Samuel, 3 dic 2026).
-- La ve solo el administrador de la finca, para dársela si se le olvidó la
-- ventana del momento. Se borra apenas la persona pone su propia contraseña.
-- La escribe y la borra solo el servidor (clave de administrador): no hay
-- políticas de insertar, cambiar ni borrar.
create table if not exists public.contrasenas_temporales (
  finca_id   uuid not null references public.fincas(id) on delete cascade,
  perfil_id  uuid not null references public.profiles(id) on delete cascade,
  contrasena text not null,
  creada_en  timestamptz not null default now(),
  primary key (finca_id, perfil_id)
);

alter table public.contrasenas_temporales enable row level security;

drop policy if exists "Admin de la finca ve las contraseñas temporales" on public.contrasenas_temporales;
create policy "Admin de la finca ve las contraseñas temporales"
  on public.contrasenas_temporales for select to authenticated
  using (public.es_administrador_finca(finca_id));

revoke all on public.contrasenas_temporales from anon;
revoke insert, update, delete on public.contrasenas_temporales from authenticated;
