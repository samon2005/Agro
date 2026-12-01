/**
 * La rentabilidad de un lote de solo levante (José, 23 nov 2026): no hay huevo,
 * así que no hay costo por huevo ni punto de equilibrio de postura. La cuenta es
 * lo que se invirtió en levantar las pollas contra lo que pagan por ellas.
 * Única fuente: la pestaña Rentabilidad de un galpón de levante lee de aquí.
 */
import type { CostoSemana } from './costoHuevo'

export interface VentaLote { tipo: string; cantidad: number; total: number }

export interface SemanaLevante {
  clave: string
  semana: number
  desde: string
  hasta: string
  alimento: number
  otros: number
  total: number
  acumulado: number
  /** Lo invertido hasta esa semana ÷ las aves que había al cerrarla */
  costoPorAve: number | null
}

export interface RentabilidadLevante {
  /** Compra de las aves + alimento + sanidad, mano de obra y gastos de la finca, hasta hoy */
  invertido: number
  compraAves: number
  avesVivas: number
  avesVendidas: number
  /** Lo que se ha cobrado por el lote (pollas, descarte, gallinaza) */
  ingreso: number
  /** Lo invertido ÷ las aves que quedaron para vender (las vivas + las ya vendidas) */
  costoPorPolla: number | null
  /** El precio con que se cuenta: el promedio de lo vendido o, si no, la meta del lote */
  precioPorPolla: number | null
  precioEsDeMeta: boolean
  gananciaPorPolla: number | null
  /** Lo que quedaría al vender las vivas al precio con que se cuenta (con los costos de hoy) */
  gananciaEsperada: number | null
  semanas: SemanaLevante[]
}

const ES_AVES = (t: string) => t === 'pollas' || t === 'descarte'

export function rentabilidadLevante(input: {
  semanas: CostoSemana[]
  /** Aves al cerrar cada semana, por clave de semana */
  saldoAves: Map<string, number>
  compraAves: number
  avesVivas: number
  ventas: VentaLote[]
  /** Precio por ave de las metas del lote */
  precioMeta: number | null
}): RentabilidadLevante {
  const { semanas, compraAves, avesVivas, ventas } = input
  let acumulado = compraAves
  const filas: SemanaLevante[] = semanas.map(s => {
    const total = s.alimento + s.directos + s.finca
    acumulado += total
    const saldo = input.saldoAves.get(s.clave) ?? null
    return {
      clave: s.clave, semana: s.semana, desde: s.desde, hasta: s.hasta,
      alimento: s.alimento, otros: s.directos + s.finca, total, acumulado,
      costoPorAve: saldo && saldo > 0 ? acumulado / saldo : null,
    }
  })
  const invertido = acumulado
  const avesVendidas = ventas.filter(v => ES_AVES(v.tipo)).reduce((s, v) => s + Number(v.cantidad), 0)
  const ingresoAves = ventas.filter(v => ES_AVES(v.tipo)).reduce((s, v) => s + Number(v.total), 0)
  const ingreso = ventas.reduce((s, v) => s + Number(v.total), 0)
  const avesParaVender = avesVivas + avesVendidas
  const costoPorPolla = avesParaVender > 0 && invertido > 0 ? invertido / avesParaVender : null
  const precioVendido = avesVendidas > 0 ? ingresoAves / avesVendidas : null
  const precioPorPolla = precioVendido ?? (input.precioMeta && input.precioMeta > 0 ? input.precioMeta : null)
  const gananciaPorPolla = precioPorPolla != null && costoPorPolla != null ? precioPorPolla - costoPorPolla : null
  const gananciaEsperada = precioPorPolla != null ? ingreso + avesVivas * precioPorPolla - invertido : null
  return {
    invertido, compraAves, avesVivas, avesVendidas, ingreso,
    costoPorPolla, precioPorPolla, precioEsDeMeta: precioVendido == null && precioPorPolla != null,
    gananciaPorPolla, gananciaEsperada, semanas: filas,
  }
}
