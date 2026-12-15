-- CB-108: Inventario con cinco categorías fijas (Fármacos, Desinfectantes, Empaque,
-- Equipos e Insumos generales) y campos según la categoría.
-- - inventario.fecha_compra: la fecha de compra del ítem.
-- - inventario_categorias.campos: qué campos usa una categoría propia de la finca
--   ('stock_minimo', 'vencimiento', 'fecha_compra'). Las fijas los traen en el código.
-- - Insumos, Objetos y Otros pasan a Insumos generales; los ítems sin categoría también.
--   (Equipos se lleva en su propia tabla, con el formulario de CB-25.)

alter table public.inventario add column if not exists fecha_compra date;
alter table public.inventario_categorias add column if not exists campos text[];

-- Las categorías propias que ya existían siguen pidiendo todo, como antes
update public.inventario_categorias
   set campos = array['stock_minimo', 'vencimiento', 'fecha_compra']
 where campos is null
   and lower(nombre) not in ('fármacos', 'farmacos', 'medicamentos', 'desinfectantes', 'empaque', 'insumos', 'insumos generales',
                             'objetos', 'otros', 'alimento', 'huevos');

-- Insumos, Objetos u Otros → Insumos generales (si la finca no tenía ya Insumos generales)
update public.inventario_categorias c set nombre = 'Insumos generales'
 where lower(c.nombre) in ('insumos', 'objetos', 'otros')
   and not exists (select 1 from public.inventario_categorias o where o.finca_id = c.finca_id and lower(o.nombre) = 'insumos generales');

-- Toda finca con ítems en Objetos, Otros, Insumos o sin categoría tiene Insumos generales
insert into public.inventario_categorias (finca_id, nombre)
select distinct i.finca_id, 'Insumos generales'
  from public.inventario i
  left join public.inventario_categorias c on c.id = i.categoria_id
 where i.tipo_alimento_aves_id is null and i.tipo_alimento_cerdos_id is null and i.tipo_alimento_pollo_id is null
   and (c.id is null or lower(c.nombre) in ('objetos', 'otros', 'insumos'))
   and not exists (select 1 from public.inventario_categorias o where o.finca_id = i.finca_id and lower(o.nombre) = 'insumos generales');

update public.inventario i
   set categoria_id = (select g.id from public.inventario_categorias g where g.finca_id = i.finca_id and lower(g.nombre) = 'insumos generales' limit 1)
  from (select i2.id from public.inventario i2 left join public.inventario_categorias c on c.id = i2.categoria_id
         where i2.tipo_alimento_aves_id is null and i2.tipo_alimento_cerdos_id is null and i2.tipo_alimento_pollo_id is null
           and (c.id is null or lower(c.nombre) in ('objetos', 'otros', 'insumos'))) x
 where i.id = x.id;
