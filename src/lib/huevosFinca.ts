import type { SupabaseClient } from '@supabase/supabase-js'
import { dbGenerico } from './especiesConfig'
import { todasLasFilas } from '@/lib/todasLasFilas'
import type { Database } from '@/types/database'
import { TAMANOS_HUEVO, type PreciosHuevo, type TamanoHuevo } from '@/lib/huevos'

export type PorTamano = Record<TamanoHuevo, number>
export const CERO: PorTamano = { c: 0, b: 0, a: 0, aa: 0, aaa: 0, jumbo: 0 }

export type ClienteHuevos = Database['public']['Tables']['clientes_huevos']['Row']

export function totalTamanos(p: PorTamano): number {
  return TAMANOS_HUEVO.reduce((s, t) => s + p[t.key], 0)
}

type ConCantidades = { cantidad_c: number; cantidad_b: number; cantidad_a: number; cantidad_aa: number; cantidad_aaa: number; cantidad_jumbo: number }

export function cantidadesDe(v: ConCantidades): PorTamano {
  return { c: Number(v.cantidad_c), b: Number(v.cantidad_b), a: Number(v.cantidad_a), aa: Number(v.cantidad_aa), aaa: Number(v.cantidad_aaa), jumbo: Number(v.cantidad_jumbo) }
}

export interface ProduccionGalpon {
  clave: string
  nombre: string
  puestos: PorTamano
  /** Ventas de antes, cuando se vendía por galpón */
  vendidos: PorTamano
}

export interface HuevosFinca {
  puestos: PorTamano
  vendidos: PorTamano
  /** Lo que hay en bodega de cada tamaño: puesto menos vendido, en toda la finca */
  disponible: PorTamano
  porGalpon: ProduccionGalpon[]
  /** Huevo puesto cada día en toda la finca, del más viejo al más nuevo (para las gráficas) */
  porDia: { fecha: string; huevos: number }[]
}

/**
 * El huevo de la finca por tamaño, contado desde los registros: lo puesto por
 * todos los galpones (también los lotes que ya salieron) menos lo vendido. Es la
 * misma cuenta que lleva la base en el inventario (migración 064).
 */
export async function cargarHuevosFinca(supabase: SupabaseClient<Database>, fincaId: string): Promise<HuevosFinca> {
  const [prodRes, ventasRes, lotesRes, galponesRes, saldoRes] = await Promise.all([
    todasLasFilas((a, b) => supabase.from('produccion_diaria_aves').select('lote_id, fecha, huevos_c, huevos_b, huevos_a, huevos_aa, huevos_aaa, huevos_jumbo, importado').eq('finca_id', fincaId).order('id').range(a, b)),
    // Solo las cantidades vendidas: el saldo lo ve también quien no ve la plata (migración 091)
    dbGenerico(supabase).from('ventas_huevos_cantidades').select('lote_id, cantidad_c, cantidad_b, cantidad_a, cantidad_aa, cantidad_aaa, cantidad_jumbo').eq('finca_id', fincaId),
    supabase.from('lotes_aves').select('id, nombre, instalacion_id').eq('finca_id', fincaId),
    supabase.from('instalaciones').select('id, nombre').eq('finca_id', fincaId),
    // Lo que había en bodega al empezar a usar la app (migración 093)
    supabase.from('saldos_iniciales_huevos').select('*').eq('finca_id', fincaId).maybeSingle(),
  ])
  const nombreGalpon = new Map((galponesRes.data ?? []).map(g => [g.id, g.nombre]))
  const claveDe = (l: { nombre: string; instalacion_id: string | null }) =>
    l.instalacion_id && nombreGalpon.has(l.instalacion_id) ? l.instalacion_id : `lote:${l.nombre}`
  const porGalpon = new Map<string, ProduccionGalpon>()
  const filaDeLote = new Map<string, ProduccionGalpon>()
  for (const l of lotesRes.data ?? []) {
    const clave = claveDe(l)
    if (!porGalpon.has(clave)) {
      porGalpon.set(clave, {
        clave, nombre: (l.instalacion_id ? nombreGalpon.get(l.instalacion_id) : null) ?? l.nombre,
        puestos: { ...CERO }, vendidos: { ...CERO },
      })
    }
    filaDeLote.set(l.id, porGalpon.get(clave)!)
  }
  const puestos = { ...CERO }
  const vendidos = { ...CERO }
  const dias = new Map<string, number>()
  for (const p of prodRes.data ?? []) {
    // La gráfica cuenta todo lo puesto, también lo importado
    dias.set(p.fecha, (dias.get(p.fecha) ?? 0) + TAMANOS_HUEVO.reduce((s, t) => s + Number(p[`huevos_${t.key}` as keyof typeof p] ?? 0), 0))
    // Igual que la base (migración 080): los días importados ya salieron, no van a la bodega
    if (p.importado) continue
    const fila = filaDeLote.get(p.lote_id)
    for (const t of TAMANOS_HUEVO) {
      const n = Number(p[`huevos_${t.key}` as keyof typeof p] ?? 0)
      puestos[t.key] += n
      if (fila) fila.puestos[t.key] += n
    }
  }
  // El saldo inicial va en su propia fila, para que cuadre con el total
  const saldo = saldoRes.data
  if (saldo) {
    const fila: ProduccionGalpon = { clave: 'saldo-inicial', nombre: `Saldo inicial (${saldo.fecha})`, puestos: { ...CERO }, vendidos: { ...CERO } }
    for (const t of TAMANOS_HUEVO) {
      const n = Number(saldo[`huevos_${t.key}` as keyof typeof saldo] ?? 0)
      puestos[t.key] += n
      fila.puestos[t.key] += n
    }
    porGalpon.set(fila.clave, fila)
  }
  for (const v of ventasRes.data ?? []) {
    const fila = v.lote_id ? filaDeLote.get(v.lote_id) : undefined
    for (const t of TAMANOS_HUEVO) {
      const n = Number(v[`cantidad_${t.key}` as keyof typeof v] ?? 0)
      vendidos[t.key] += n
      if (fila) fila.vendidos[t.key] += n
    }
  }
  const disponible = Object.fromEntries(TAMANOS_HUEVO.map(t => [t.key, puestos[t.key] - vendidos[t.key]])) as PorTamano
  return {
    puestos, vendidos, disponible,
    porDia: [...dias].map(([fecha, huevos]) => ({ fecha, huevos })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    porGalpon: [...porGalpon.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true })),
  }
}

/**
 * Precio de cada tamaño para un cliente en una fecha: el suyo si lo tiene (con
 * contrato, solo mientras el contrato rige); si no, el de la finca.
 */
export function preciosParaCliente(finca: PreciosHuevo, cliente: ClienteHuevos | null | undefined, fecha: string): PreciosHuevo {
  if (!cliente || (cliente.contrato && !contratoVigente(cliente, fecha))) return finca
  const propio = (v: number | null) => (v != null && Number(v) > 0 ? Number(v) : null)
  return {
    c: propio(cliente.precio_c) ?? finca.c,
    b: propio(cliente.precio_b) ?? finca.b,
    a: propio(cliente.precio_a) ?? finca.a,
    aa: propio(cliente.precio_aa) ?? finca.aa,
    aaa: propio(cliente.precio_aaa) ?? finca.aaa,
    jumbo: propio(cliente.precio_jumbo) ?? finca.jumbo,
  }
}

/** ¿El contrato del cliente rige en una fecha? */
export function contratoVigente(c: ClienteHuevos, fecha: string): boolean {
  if (!c.contrato) return false
  return (!c.contrato_desde || c.contrato_desde <= fecha) && (!c.contrato_hasta || c.contrato_hasta >= fecha)
}
