-- CB-107: el pago de nómina lleva la fecha en que se hizo y entra a Finanzas.
-- - La fecha (pagos_nomina.fecha, ya existía con hoy por defecto) no puede ser futura
--   ni anterior al inicio del trabajo de la persona.
-- - Cada pago crea un costo de Mano de obra de toda la finca, en la fecha del pago,
--   en la tabla de costos de la especie de la finca. Si el pago se corrige, el costo
--   se corrige; si se borra, el costo se borra (on delete cascade).

alter table public.costos_lote_aves   add column if not exists pago_nomina_id uuid unique references public.pagos_nomina(id) on delete cascade;
alter table public.costos_lote_cerdos add column if not exists pago_nomina_id uuid unique references public.pagos_nomina(id) on delete cascade;
alter table public.costos_lote_pollo  add column if not exists pago_nomina_id uuid unique references public.pagos_nomina(id) on delete cascade;

create or replace function public.validar_pago_nomina()
returns trigger language plpgsql as $$
declare
  hoy date := (now() at time zone 'America/Bogota')::date;
  inicio date;
begin
  if new.fecha > hoy then
    raise exception 'La fecha del pago no puede ser futura';
  end if;
  select fecha_inicio_contrato into inicio from public.profiles where id = new.perfil_id;
  if inicio is not null and new.fecha < inicio then
    raise exception 'La fecha del pago es antes del inicio del trabajo de la persona';
  end if;
  return new;
end $$;

drop trigger if exists validar_pago_nomina on public.pagos_nomina;
create trigger validar_pago_nomina before insert or update on public.pagos_nomina
  for each row execute function public.validar_pago_nomina();

create or replace function public.costo_de_pago_nomina()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  especie text;
  tabla text;
  nombre text;
  descr text;
begin
  select tipo_produccion[1] into especie from fincas where id = new.finca_id;
  tabla := case especie
    when 'cerdos' then 'costos_lote_cerdos'
    when 'pollo_engorde' then 'costos_lote_pollo'
    else 'costos_lote_aves' end;
  select coalesce(full_name, 'Persona') into nombre from profiles where id = new.perfil_id;
  descr := 'Nómina · ' || nombre || ' · del ' || to_char(new.desde, 'DD/MM/YYYY') || ' al ' || to_char(new.hasta, 'DD/MM/YYYY');

  if tg_op = 'UPDATE' then
    execute format('update %I set fecha = $1, monto = $2, descripcion = $3 where pago_nomina_id = $4', tabla)
      using new.fecha, new.monto, descr, new.id;
    if found then return new; end if;
  end if;

  execute format('insert into %I (finca_id, lote_id, fecha, categoria, descripcion, monto, observaciones, registrado_por, pago_nomina_id)
                  values ($1, null, $2, ''mano_obra'', $3, $4, $5, $6, $7)', tabla)
    using new.finca_id, new.fecha, descr, new.monto, 'Pago de nómina (Equipo → Nómina → Pago)', new.registrado_por, new.id;
  return new;
end $$;

drop trigger if exists costo_de_pago_nomina on public.pagos_nomina;
create trigger costo_de_pago_nomina after insert or update on public.pagos_nomina
  for each row execute function public.costo_de_pago_nomina();

-- Los pagos que ya estaban (si hay) pasan a Finanzas con su fecha
update public.pagos_nomina set monto = monto
 where not exists (select 1 from public.costos_lote_aves c where c.pago_nomina_id = pagos_nomina.id)
   and not exists (select 1 from public.costos_lote_cerdos c where c.pago_nomina_id = pagos_nomina.id)
   and not exists (select 1 from public.costos_lote_pollo c where c.pago_nomina_id = pagos_nomina.id);
