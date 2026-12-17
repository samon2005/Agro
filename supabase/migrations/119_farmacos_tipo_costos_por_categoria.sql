-- CB-118: el fármaco dice de qué tipo es (vacuna, antibiótico…) y su mecanismo.
-- CB-119: al editar un ítem, sus compras en Finanzas siguen su categoría y su nombre.
-- CB-121: repone la lista de vacunas de las fincas que quedaron solo con la del Inventario.
-- CB-123: las compras de Inventario salen en Finanzas con su categoría, no como «Otro».

alter table public.inventario add column if not exists tipo_farmaco text
  check (tipo_farmaco is null or tipo_farmaco in ('vacuna', 'antibiotico', 'antiparasitario', 'vitamina', 'antiinflamatorio', 'otro'));
alter table public.inventario add column if not exists mecanismo text;

update public.inventario i set tipo_farmaco = case when i.es_vacuna then 'vacuna' else 'otro' end
  from public.inventario_categorias c
 where c.id = i.categoria_id and lower(c.nombre) in ('fármacos', 'farmacos', 'medicamentos') and i.tipo_farmaco is null;

-- La categoría de un costo ya no es una lista cerrada: la de Inventario entra con su nombre
alter table public.costos_lote_aves drop constraint if exists costos_lote_aves_categoria_check;
alter table public.costos_lote_aves add constraint costos_lote_aves_categoria_check check (btrim(categoria) <> '');
alter table public.costos_lote_cerdos drop constraint if exists costos_lote_cerdos_categoria_check;
alter table public.costos_lote_cerdos add constraint costos_lote_cerdos_categoria_check check (btrim(categoria) <> '');
alter table public.costos_lote_pollo drop constraint if exists costos_lote_pollo_categoria_check;
alter table public.costos_lote_pollo add constraint costos_lote_pollo_categoria_check check (btrim(categoria) <> '');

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

  if new.costo_total is null or new.costo_total <= 0 then
    execute format('delete from %I where movimiento_inventario_id = $1', tabla) using new.id;
    return new;
  end if;

  categoria_costo := case when lower(cat) = 'medicamentos' then 'Fármacos' when btrim(cat) = '' then 'Insumos generales' else cat end;
  descr := 'Compra · ' || item || ' · ' || trim(to_char(new.cantidad, 'FM999G999G990D999'))  || case when unidad <> '' then ' ' || unidad else '' end;
  execute format('insert into %I (finca_id, lote_id, fecha, categoria, descripcion, monto, proveedor, observaciones, registrado_por, movimiento_inventario_id)
                  values ($1, null, $2, $3, $4, $5, $6, $7, $8, $9)
                  on conflict (movimiento_inventario_id) do update
                    set fecha = excluded.fecha, categoria = excluded.categoria, descripcion = excluded.descripcion,
                        monto = excluded.monto, proveedor = excluded.proveedor', tabla)
    using finca, new.fecha, categoria_costo, descr, new.costo_total, new.proveedor, 'Compra registrada en Inventario', new.usuario_id, new.id;
  return new;
end $$;

-- Si el ítem cambia de categoría, nombre o unidad, sus costos se rehacen
create or replace function public.rehacer_costos_del_item()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update movimientos_inventario set costo_total = costo_total where inventario_id = new.id and tipo = 'entrada' and costo_total is not null;
  return new;
end $$;
drop trigger if exists rehacer_costos_del_item on public.inventario;
create trigger rehacer_costos_del_item after update of categoria_id, nombre, unidad_medida on public.inventario
  for each row when (old.categoria_id is distinct from new.categoria_id or old.nombre is distinct from new.nombre or old.unidad_medida is distinct from new.unidad_medida)
  execute function public.rehacer_costos_del_item();

create or replace function public.rehacer_costos_de_categoria()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update movimientos_inventario m set costo_total = m.costo_total from inventario i
   where i.id = m.inventario_id and i.categoria_id = new.id and m.tipo = 'entrada' and m.costo_total is not null;
  return new;
end $$;
drop trigger if exists rehacer_costos_de_categoria on public.inventario_categorias;
create trigger rehacer_costos_de_categoria after update of nombre on public.inventario_categorias
  for each row when (old.nombre is distinct from new.nombre) execute function public.rehacer_costos_de_categoria();

-- Las compras anteriores quedan con su categoría
update public.movimientos_inventario set costo_total = costo_total where tipo = 'entrada' and costo_total is not null;

-- CB-121: a la lista que quedó incompleta (nada en el esquema, ninguna semana) se le reponen las de arranque
with afectadas as (
  select finca_id, max(orden) as ultimo from public.vacunas_finca
   group by finca_id having count(*) < 5 and not bool_or(en_esquema) and count(semana_vida) = 0
), iniciales(nombre, pos) as (
  values ('Marek', 1), ('Newcastle + Bronquitis', 2), ('Gumboro', 3), ('Viruela aviar', 4), ('Encefalomielitis aviar', 5)
)
insert into public.vacunas_finca (finca_id, nombre, orden, en_esquema)
select a.finca_id, x.nombre, a.ultimo + x.pos, false from afectadas a cross join iniciales x
 where not exists (select 1 from public.vacunas_finca v where v.finca_id = a.finca_id
   and btrim(regexp_replace(lower(translate(v.nombre, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou')), '\s+', ' ', 'g')) = btrim(lower(translate(x.nombre, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'))))
on conflict do nothing;
