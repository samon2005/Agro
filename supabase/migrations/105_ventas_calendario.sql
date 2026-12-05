-- CB-32 (José, 3 dic 2026): las ventas salen en el Calendario SIN valores, también
-- para quien no ve la plata. Solo fecha, galpón, qué y cuánto se vendió y el cliente.
create or replace function public.ventas_calendario(p_finca uuid)
 returns table(id uuid, origen text, lote_id uuid, fecha date, tipo text, cantidad numeric, unidad text, cliente text)
 language sql stable security definer set search_path to 'public'
as $function$
  select v.id, 'huevo', v.lote_id, v.fecha, 'huevo',
         (v.cantidad_c + v.cantidad_b + v.cantidad_a + v.cantidad_aa + v.cantidad_aaa + v.cantidad_jumbo)::numeric, 'huevos', v.cliente
    from ventas_huevos_aves v where v.finca_id = p_finca and es_miembro_finca(p_finca)
  union all
  select a.id, 'aves', a.lote_id, a.fecha, a.tipo, a.cantidad, a.unidad, a.cliente
    from ventas_aves_lote a where a.finca_id = p_finca and es_miembro_finca(p_finca);
$function$;
revoke execute on function public.ventas_calendario(uuid) from anon, public;
grant execute on function public.ventas_calendario(uuid) to authenticated;
