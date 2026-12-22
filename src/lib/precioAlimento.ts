import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * CB-154: un alimento sin precio por bulto no puede quedar así. Lo registra quien no ve dinero
 * (Zootecnista, Operario) y el Administrador o el Dueño lo completan. «Falta el precio» se
 * calcula del propio dato: un alimento activo sin precio (o en cero).
 */
export interface AlimentoSinPrecio {
  id: string
  nombre: string
  creado: string
  /** Quién lo registró (si la base lo deja ver) */
  quien: string | null
  /** Entradas de este alimento que todavía no cuentan en Finanzas */
  entradasSinCosto: number
}

export const sinPrecio = (t: { precio_bulto: number | null }) => !(Number(t.precio_bulto ?? 0) > 0)

/** Los alimentos activos de la finca a los que les falta el precio por bulto */
export async function cargarAlimentosSinPrecio(supabase: SupabaseClient, fincaId: string): Promise<AlimentoSinPrecio[]> {
  const { data } = await supabase.from('tipos_alimento_aves')
    .select('id, nombre, created_at, registrado_por')
    .eq('finca_id', fincaId).eq('activo', true).or('precio_bulto.is.null,precio_bulto.eq.0').order('created_at')
  const tipos = (data ?? []) as { id: string; nombre: string; created_at: string; registrado_por: string | null }[]
  if (tipos.length === 0) return []
  const ids = [...new Set(tipos.map(t => t.registrado_por).filter((x): x is string => !!x))]
  const [{ data: perfiles }, { data: entradas }] = await Promise.all([
    ids.length ? supabase.from('profiles').select('id, full_name').in('id', ids) : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
    supabase.from('entradas_alimento_aves').select('tipo_alimento_id').eq('finca_id', fincaId).is('precio_bulto', null).in('tipo_alimento_id', tipos.map(t => t.id)),
  ])
  const nombres = new Map(((perfiles ?? []) as { id: string; full_name: string | null }[]).map(p => [p.id, p.full_name]))
  const conteo = new Map<string, number>()
  for (const e of (entradas ?? []) as { tipo_alimento_id: string }[]) conteo.set(e.tipo_alimento_id, (conteo.get(e.tipo_alimento_id) ?? 0) + 1)
  return tipos.map(t => ({
    id: t.id, nombre: t.nombre, creado: t.created_at,
    quien: (t.registrado_por && nombres.get(t.registrado_por)) || null,
    entradasSinCosto: conteo.get(t.id) ?? 0,
  }))
}

/** «lo registró Ana el 12 dic» */
export function quienYCuando(a: Pick<AlimentoSinPrecio, 'quien' | 'creado'>): string {
  const cuando = new Date(a.creado).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
  return `${a.quien ? `lo registró ${a.quien} el` : 'se registró el'} ${cuando}`
}

/**
 * Al completar el precio del alimento, sus entradas que no tenían precio pasan a Finanzas como
 * costo del alimento, con la fecha de la entrada (igual que CB-111 en Inventario).
 */
export async function pasarEntradasAFinanzas(supabase: SupabaseClient, fincaId: string, tipoId: string, nombre: string, precio: number): Promise<number> {
  if (!(precio > 0)) return 0
  const { data: entradas } = await supabase.from('entradas_alimento_aves')
    .select('id, lote_id, fecha, cantidad_bultos, proveedor').eq('finca_id', fincaId).eq('tipo_alimento_id', tipoId).is('precio_bulto', null)
  const lista = (entradas ?? []) as { id: string; lote_id: string | null; fecha: string; cantidad_bultos: number; proveedor: string | null }[]
  if (lista.length === 0) return 0
  const { data: yaTienen } = await supabase.from('costos_lote_aves').select('entrada_alimento_id').in('entrada_alimento_id', lista.map(e => e.id))
  const hechas = new Set(((yaTienen ?? []) as { entrada_alimento_id: string | null }[]).map(c => c.entrada_alimento_id))
  const faltan = lista.filter(e => !hechas.has(e.id))
  if (faltan.length === 0) return 0
  const { error } = await supabase.from('costos_lote_aves').insert(faltan.map(e => ({
    lote_id: e.lote_id, finca_id: fincaId, fecha: e.fecha, categoria: 'alimento',
    descripcion: `Entrada de alimento: ${nombre} (${Number(e.cantidad_bultos)} bultos)`,
    monto: Number(e.cantidad_bultos) * precio, proveedor: e.proveedor, entrada_alimento_id: e.id,
  })))
  return error ? 0 : faltan.length
}
