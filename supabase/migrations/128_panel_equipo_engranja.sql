-- Panel del equipo Engranja (19 dic 2026): las fincas, los prospectos y el plan
-- de la empresa. Solo entran las dos cuentas del equipo.
--
-- OJO: el registro de la app no confirma el correo, así que NO se da acceso por
-- correo (cualquiera podría registrarse con él). Se enlaza la cuenta (perfil_id)
-- a mano, desde la base, cuando su dueño confirma que la creó.

create table if not exists public.equipo_engranja (
  email      text primary key,
  nombre     text not null,
  perfil_id  uuid unique references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.equipo_engranja enable row level security;
revoke all on public.equipo_engranja from anon, authenticated;

create or replace function public.es_equipo_engranja()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from equipo_engranja where perfil_id = auth.uid());
$$;
revoke execute on function public.es_equipo_engranja() from anon, public;
grant execute on function public.es_equipo_engranja() to authenticated;

insert into public.equipo_engranja (email, nombre) values
  ('samuelroldanlaverde@gmail.com', 'Samuel'),
  ('jose.dlg05@hotmail.com', 'José')
on conflict (email) do nothing;

create table if not exists public.prospectos (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null check (length(trim(nombre)) > 0),
  finca       text,
  telefono    text,
  correo      text,
  municipio   text,
  especie     text,
  animales    integer check (animales >= 0),
  etapa       text not null default 'nuevo' check (etapa in ('nuevo','contactado','demo','propuesta','ganado','perdido')),
  siguiente   text,
  fecha_siguiente date,
  responsable text,
  notas       text,
  created_at  timestamptz not null default now()
);

create table if not exists public.seguimiento_fincas (
  finca_id   uuid primary key references public.fincas(id) on delete cascade,
  estado     text not null default 'sin_clasificar' check (estado in ('sin_clasificar','cliente','piloto','prueba','inactiva')),
  notas      text,
  updated_at timestamptz not null default now()
);

create table if not exists public.plan_empresa (
  clave      text primary key check (clave in ('vision','mision','valores')),
  texto      text not null default '',
  borrador   boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.metas_empresa (
  id           uuid primary key default gen_random_uuid(),
  area         text not null default 'Clientes',
  titulo       text not null check (length(trim(titulo)) > 0),
  objetivo     numeric not null default 1 check (objetivo > 0),
  avance       numeric not null default 0 check (avance >= 0),
  unidad       text,
  fecha_limite date,
  responsable  text,
  created_at   timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['prospectos','seguimiento_fincas','plan_empresa','metas_empresa'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "Equipo Engranja" on public.%I', t);
    execute format('create policy "Equipo Engranja" on public.%I for all to authenticated using (es_equipo_engranja()) with check (es_equipo_engranja())', t);
  end loop;
end $$;

-- Todas las fincas, en modo de consulta: no da permiso para entrar ni editarlas
create or replace function public.panel_fincas()
returns table(
  id uuid, nombre text, municipio text, departamento text, tipo_produccion text[], created_at timestamptz,
  propietario_nombre text, propietario_correo text, miembros bigint, aves bigint, ultimo_registro date
)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not es_equipo_engranja() then
    raise exception 'Solo el equipo de Engranja' using hint = 'sin_permiso';
  end if;
  return query
  select f.id, f.nombre, f.municipio, f.departamento, f.tipo_produccion, f.created_at,
         p.full_name, u.email::text,
         (select count(*) from finca_miembros m where m.finca_id = f.id),
         (select coalesce(sum(l.aves_actuales), 0)::bigint from lotes_aves l where l.finca_id = f.id and l.estado in ('activo','preparacion')),
         (select max(x.fecha) from produccion_diaria_aves x where x.finca_id = f.id)
    from fincas f
    left join profiles p on p.id = f.propietario_id
    left join auth.users u on u.id = f.propietario_id
   order by f.created_at desc;
end $$;
revoke execute on function public.panel_fincas() from anon, public;
grant execute on function public.panel_fincas() to authenticated;

-- Punto de partida del plan: es un borrador para que el equipo lo cambie
insert into public.plan_empresa (clave, texto, borrador) values
  ('mision', 'Ayudar a las fincas avícolas y porcícolas a anotar lo que pasa cada día y a decidir con datos, con una herramienta sencilla que se usa desde el celular.', true),
  ('vision', 'En 2027, ser la app con la que las granjas pequeñas y medianas de Antioquia manejan su producción, sus costos y su equipo sin cuadernos.', true),
  ('valores', 'Sencillez. Datos confiables. Hablar como el productor. Estar cerca de la finca.', true)
on conflict (clave) do nothing;

insert into public.metas_empresa (area, titulo, objetivo, unidad, fecha_limite)
select * from (values
  ('Clientes', 'Fincas usando Engranja cada semana', 30, 'fincas', date '2027-12-31'),
  ('Ventas', 'Fincas pagando', 15, 'fincas', date '2027-12-31'),
  ('Ventas', 'Demostraciones en finca', 60, 'demos', date '2027-12-31'),
  ('Producto', 'Registro del día en menos de 2 minutos', 1, 'logro', date '2027-06-30'),
  ('Marca', 'Marca registrada y página publicada', 2, 'logros', date '2027-06-30')
) v(a, t, o, u, f)
where not exists (select 1 from public.metas_empresa);
