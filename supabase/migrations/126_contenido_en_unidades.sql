-- CB-139: el contenido de cada envase también se cuenta en unidades (cubetas, bandejas, bolsas).
-- La restricción de la 120 no dejaba guardarlas.
alter table public.inventario drop constraint if exists inventario_contenido_unidad_check;
alter table public.inventario add constraint inventario_contenido_unidad_check
  check (contenido_unidad is null or contenido_unidad in ('ml', 'litros', 'g', 'kg', 'dosis', 'unidades', 'cubetas', 'bandejas', 'bolsas'));
