-- CB-27 (José): el Zootecnista y el Operario no ven ni registran precios.
-- La venta de lechones al destete ya no les exige el precio: queda en null y lo
-- pone después quien ve la plata (Historial → Destetes → Poner precio).
-- Cambia solo esa condición de registrar_destete (como en la 092).
do $mig$
declare
  def text;
  antes constant text := 'IF p_precio_lechon IS NULL OR p_precio_lechon <= 0 THEN';
  despues constant text := 'IF p_precio_lechon <= 0 OR (p_precio_lechon IS NULL AND puede_ver_dinero(pa.finca_id)) THEN';
begin
  select pg_get_functiondef(p.oid) into def from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname = 'registrar_destete';
  if position(despues in def) > 0 then return; end if;
  if position(antes in def) = 0 then raise exception 'registrar_destete no tiene la condición esperada'; end if;
  execute replace(def, antes, despues);
end
$mig$;
