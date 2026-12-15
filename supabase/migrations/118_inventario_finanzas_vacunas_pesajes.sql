-- CB-111, CB-113, CB-114 y CB-115: todo se conecta y cada dato se escribe una vez.
--
-- CB-111  Una compra (entrada de stock) lleva cantidad, precio por unidad y total, y entra
--         a Finanzas como costo en la fecha de la compra. Si se corrige o se borra, Finanzas
--         se ajusta. Sin costo (quien no ve dinero) queda "falta el costo" y Finanzas no la cuenta.
-- CB-113  Un fármaco se marca "es una vacuna" y dice cuántas dosis trae cada unidad (frasco).
--         Vacunar descuenta del stock: una dosis por ave vacunada.
-- CB-114  La vacuna del esquema, la del Inventario y la del registro son la misma:
--         vacunas_finca.inventario_id y vacunaciones_aves.inventario_id.
-- CB-115  Un pesaje programado tiene responsable y le sale en Mis tareas.

-- ───────── Inventario ─────────
alter table public.inventario add column if not exists es_vacuna boolean not null default false;
alter table public.inventario add column if not exists dosis_por_unidad numeric check (dosis_por_unidad is null or dosis_por_unidad > 0);
alter table public.inventario add column if not exists presentacion text;

alter table public.movimientos_inventario add column if not exists precio_unitario numeric check (precio_unitario is null or precio_unitario >= 0);
alter table public.movimientos_inventario add column if not exists costo_total numeric check (costo_total is null or costo_total >= 0);
alter table public.movimientos_inventario add column if not exists proveedor text;

-- Los costos de Finanzas que vienen de una compra
alter table public.costos_lote_aves   add column if not exists movimiento_inventario_id uuid unique references public.movimientos_inventario(id) on delete cascade;
alter table public.costos_lote_cerdos add column if not exists movimiento_inventario_id uuid unique references public.movimientos_inventario(id) on delete cascade;
alter table public.costos_lote_pollo  add column if not exists movimiento_inventario_id uuid unique references public.movimientos_inventario(id) on delete cascade;

-- Vacunas: la misma en el esquema, el Inventario y el registro
alter table public.vacunas_finca add column if not exists inventario_id uuid references public.inventario(id) on delete set null;
alter table public.vacunaciones_aves add column if not exists inventario_id uuid references public.inventario(id) on delete set null;
-- El movimiento de stock de una vacunación: si se borra la vacunación, el stock se devuelve
alter table public.movimientos_inventario add column if not exists vacunacion_id uuid unique references public.vacunaciones_aves(id) on delete cascade;

-- ───────── El stock sigue a los movimientos: al borrar o corregir uno, se devuelve o se ajusta ─────────
create or replace function public.revertir_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.tipo = 'entrada' then
    update inventario set cantidad_actual = cantidad_actual - old.cantidad where id = old.inventario_id;
  elsif old.tipo = 'salida' then
    update inventario set cantidad_actual = cantidad_actual + old.cantidad where id = old.inventario_id;
  end if;
  return old;
end $$;
drop trigger if exists on_movimiento_inventario_borrado on public.movimientos_inventario;
create trigger on_movimiento_inventario_borrado after delete on public.movimientos_inventario
  for each row execute function public.revertir_stock();

create or replace function public.ajustar_stock_al_corregir()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tipo = old.tipo and new.cantidad <> old.cantidad then
    if new.tipo = 'entrada' then
      update inventario set cantidad_actual = cantidad_actual + (new.cantidad - old.cantidad) where id = new.inventario_id;
    elsif new.tipo = 'salida' then
      update inventario set cantidad_actual = cantidad_actual - (new.cantidad - old.cantidad) where id = new.inventario_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists on_movimiento_inventario_corregido on public.movimientos_inventario;
create trigger on_movimiento_inventario_corregido after update on public.movimientos_inventario
  for each row execute function public.ajustar_stock_al_corregir();

-- ───────── CB-111: la compra entra a Finanzas ─────────
create or replace function public.costo_de_compra_inventario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  finca uuid;
  especie text;
  tabla text;
  item text;
  unidad text;
  cat text;
  categoria_costo text;
  descr text;
begin
  if new.tipo <> 'entrada' then return new; end if;
  select i.finca_id, i.nombre, coalesce(i.unidad_medida, ''), coalesce(c.nombre, '')
    into finca, item, unidad, cat
    from inventario i left join inventario_categorias c on c.id = i.categoria_id where i.id = new.inventario_id;
  if finca is null then return new; end if;
  select tipo_produccion[1] into especie from fincas where id = finca;
  tabla := case especie when 'cerdos' then 'costos_lote_cerdos' when 'pollo_engorde' then 'costos_lote_pollo' else 'costos_lote_aves' end;

  -- Sin costo (o en cero) no hay nada que contar en Finanzas
  if new.costo_total is null or new.costo_total <= 0 then
    execute format('delete from %I where movimiento_inventario_id = $1', tabla) using new.id;
    return new;
  end if;

  categoria_costo := case when lower(cat) in ('fármacos', 'farmacos', 'medicamentos', 'desinfectantes') then 'sanitario' else 'otro' end;
  descr := 'Compra · ' || item || ' · ' || trim(to_char(new.cantidad, 'FM999G999G990D999'))  || case when unidad <> '' then ' ' || unidad else '' end;
  execute format('insert into %I (finca_id, lote_id, fecha, categoria, descripcion, monto, proveedor, observaciones, registrado_por, movimiento_inventario_id)
                  values ($1, null, $2, $3, $4, $5, $6, $7, $8, $9)
                  on conflict (movimiento_inventario_id) do update
                    set fecha = excluded.fecha, categoria = excluded.categoria, descripcion = excluded.descripcion,
                        monto = excluded.monto, proveedor = excluded.proveedor', tabla)
    using finca, new.fecha, categoria_costo, descr, new.costo_total, new.proveedor, 'Compra registrada en Inventario', new.usuario_id, new.id;
  return new;
end $$;
drop trigger if exists costo_de_compra_inventario on public.movimientos_inventario;
create trigger costo_de_compra_inventario after insert or update on public.movimientos_inventario
  for each row execute function public.costo_de_compra_inventario();

-- ───────── CB-113: vacunar descuenta del stock ─────────
create or replace function public.stock_de_vacunacion()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  dosis numeric;
  cuanto numeric;
begin
  if new.inventario_id is null or coalesce(new.numero_aves, 0) <= 0 then
    delete from movimientos_inventario where vacunacion_id = new.id;
    return new;
  end if;
  select coalesce(dosis_por_unidad, 1) into dosis from inventario where id = new.inventario_id;
  cuanto := round(new.numero_aves::numeric / coalesce(dosis, 1), 3);
  update movimientos_inventario
     set inventario_id = new.inventario_id, cantidad = cuanto, fecha = new.fecha_aplicacion, motivo = 'Vacunación: ' || new.vacuna
   where vacunacion_id = new.id;
  if not found then
    insert into movimientos_inventario (inventario_id, tipo, cantidad, motivo, fecha, usuario_id, vacunacion_id)
    values (new.inventario_id, 'salida', cuanto, 'Vacunación: ' || new.vacuna, new.fecha_aplicacion, new.registrado_por, new.id);
  end if;
  return new;
end $$;
drop trigger if exists stock_de_vacunacion on public.vacunaciones_aves;
create trigger stock_de_vacunacion after insert or update of inventario_id, numero_aves, fecha_aplicacion, vacuna on public.vacunaciones_aves
  for each row execute function public.stock_de_vacunacion();

-- ───────── CB-115: el pesaje programado tiene responsable y le sale en Mis tareas ─────────
alter table public.actividades_programadas add column if not exists responsable_id uuid references public.profiles(id) on delete set null;
alter table public.tareas_operarios add column if not exists actividad_id uuid unique references public.actividades_programadas(id) on delete cascade;

create or replace function public.tarea_de_pesaje()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  galpon text;
begin
  if new.tipo <> 'pesaje' or new.responsable_id is null then
    delete from tareas_operarios where actividad_id = new.id;
    return new;
  end if;
  select coalesce(nombre, 'la finca') into galpon from lotes_aves where id = new.lote_id;
  galpon := coalesce(galpon, 'toda la finca');
  update tareas_operarios
     set operario_id = new.responsable_id, fecha = new.fecha, descripcion = 'Pesaje · ' || galpon,
         estado = case when new.hecha then 'completada' else 'pendiente' end,
         completada_en = case when new.hecha then coalesce(completada_en, now()) else null end
   where actividad_id = new.id;
  if not found then
    insert into tareas_operarios (finca_id, operario_id, descripcion, fecha, estado, prioridad, repetir, labor, notas, actividad_id)
    values (new.finca_id, new.responsable_id, 'Pesaje · ' || galpon, new.fecha,
            case when new.hecha then 'completada' else 'pendiente' end, 'normal', 'no', 'pesaje', new.nota, new.id);
  end if;
  return new;
end $$;
drop trigger if exists tarea_de_pesaje on public.actividades_programadas;
create trigger tarea_de_pesaje after insert or update on public.actividades_programadas
  for each row execute function public.tarea_de_pesaje();
