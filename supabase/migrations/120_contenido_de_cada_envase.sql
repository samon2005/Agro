-- CB-125: el contenido de cada envase como número (500 ml, 1000 dosis) para comparar precios entre proveedores.
alter table public.inventario add column if not exists contenido_envase numeric
  check (contenido_envase is null or contenido_envase > 0);
alter table public.inventario add column if not exists contenido_unidad text
  check (contenido_unidad is null or contenido_unidad in ('ml', 'litros', 'g', 'kg', 'dosis'));
