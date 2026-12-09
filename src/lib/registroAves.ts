/**
 * El registro de aves en un galpón con las respuestas de José (19 nov 2026):
 * cómo llegan, para qué entran, las metas de cada propósito, la lista de
 * chequeo antes de vender y los recordatorios que deja el lote.
 * Única fuente: el registro, el cambio de propósito, la venta y el inicio de
 * postura leen de aquí.
 */
import type { Proposito } from './lotesAves'
import type { ConfigAves } from './configAves'
import { sumarDias } from '@/lib/cierreSemanal'

export type Llegada = 'pollitas_dia' | 'levantadas' | 'en_postura'

export const LLEGADAS: { v: Llegada; t: string; d: string }[] = [
  { v: 'pollitas_dia', t: 'Polla de levante', d: 'Llegan para levantarlas, de días o de semanas; después se decide si ponen aquí o se venden' },
  { v: 'levantadas', t: 'Levantadas, listas para poner', d: 'Llegan de 16 a 18 semanas: todavía no ponen, pero están a punto' },
  { v: 'en_postura', t: 'Ya en postura', d: 'Llegan poniendo: solo queda registrar la postura diaria' },
]

/** La edad con que suelen llegar, para proponerla en el formulario */
export const EDAD_TIPICA: Record<Llegada, { valor: string; unidad: 'dias' | 'semanas' }> = {
  pollitas_dia: { valor: '1', unidad: 'dias' },
  levantadas: { valor: '17', unidad: 'semanas' },
  en_postura: { valor: '', unidad: 'semanas' },
}

/** Descripción de 1 o 2 renglones de cada propósito (José) */
export const DESCRIPCION_PROPOSITO: Record<Proposito, string> = {
  ciclo_completo: 'Levante y postura en la finca. Al final se venden las aves de descarte.',
  venta_postura: 'Se venden a mitad de la postura. No es lo común, pero puede pasar.',
  venta_levante: 'Se levantan y se venden como pollas para que pongan en otra granja. Nada de postura.',
}

export type ClaveMeta =
  | 'pico' | 'posturaVenta' | 'huevosAve' | 'huevosAcumulados' | 'mortalidadSemana' | 'mortalidadAcumulada'
  | 'semanasCiclo' | 'semanaVenta' | 'pesoHuevo' | 'consumo' | 'conversion' | 'pesoAves' | 'gananciaPeso'
  | 'uniformidad' | 'precioVenta' | 'avesVender'

/** Las metas de cada propósito (José, punto 5). Las unidades son sugeridas. */
/** `levante`: solo tiene sentido si las aves se levantan aquí (no si llegan ya en postura). CB-06, José 1 dic 2026 */
export const METAS_LOTE: { k: ClaveMeta; t: string; u: string; para: Proposito[]; levante?: true }[] = [
  { k: 'pico', t: 'Postura en el pico', u: '%', para: ['ciclo_completo'] },
  { k: 'posturaVenta', t: 'Postura al vender', u: '%', para: ['venta_postura'] },
  { k: 'huevosAve', t: 'Huevos por ave alojada al final', u: 'huevos/ave', para: ['ciclo_completo'] },
  { k: 'huevosAcumulados', t: 'Huevos acumulados', u: 'huevos', para: ['ciclo_completo', 'venta_postura'] },
  { k: 'mortalidadSemana', t: 'Mortalidad de la semana', u: '%', para: ['ciclo_completo', 'venta_levante', 'venta_postura'] },
  { k: 'mortalidadAcumulada', t: 'Mortalidad acumulada', u: '%', para: ['ciclo_completo', 'venta_levante', 'venta_postura'] },
  { k: 'semanasCiclo', t: 'Semanas de ciclo', u: 'semanas', para: ['ciclo_completo'] },
  { k: 'semanaVenta', t: 'Semana de venta', u: 'semana de vida', para: ['venta_levante', 'venta_postura'] },
  { k: 'pesoHuevo', t: 'Peso promedio del huevo', u: 'g', para: ['ciclo_completo'] },
  { k: 'consumo', t: 'Alimento por ave al día', u: 'g/ave/día', para: ['ciclo_completo', 'venta_levante'] },
  { k: 'conversion', t: 'Conversión', u: 'kg alimento/kg huevo', para: ['ciclo_completo'] },
  { k: 'pesoAves', t: 'Peso de las aves (al vender o por semana)', u: 'g', para: ['ciclo_completo', 'venta_levante', 'venta_postura'] },
  { k: 'gananciaPeso', t: 'Ganancia de peso (levante)', u: 'g/semana', para: ['ciclo_completo', 'venta_levante', 'venta_postura'], levante: true },
  { k: 'uniformidad', t: 'Uniformidad (levante)', u: '%', para: ['ciclo_completo', 'venta_levante', 'venta_postura'], levante: true },
  { k: 'precioVenta', t: 'Precio de venta', u: '$ por ave', para: ['venta_levante', 'venta_postura'] },
  { k: 'avesVender', t: 'Aves a vender', u: 'aves', para: ['venta_levante', 'venta_postura'] },
]

export type MetasLote = Partial<Record<ClaveMeta, number>> & {
  /** CB-18: 1 si la Semana de venta se cambió a mano (ya no sigue al fin del ciclo) */
  semanaVentaManual?: number
}

/**
 * CB-18: la Semana de venta de las metas sigue a la salida del lote mientras no
 * se haya cambiado a mano. Devuelve las metas con la semana nueva, o null si no cambia.
 */
export function metasConSalida(metas: MetasLote | null | undefined, semanaSalida: number | null): MetasLote | null {
  if (!metas || metas.semanaVentaManual || metas.semanaVenta == null || semanaSalida == null) return null
  if (metas.semanaVenta === semanaSalida) return null
  return { ...metas, semanaVenta: semanaSalida }
}

/** Las metas del propósito; si las aves llegan ya en postura, sin las de levante (CB-06) */
export const metasDe = (p: Proposito, llegada?: Llegada | null) =>
  METAS_LOTE.filter(m => m.para.includes(p) && !(m.levante && llegada === 'en_postura'))

/** Solo las metas del propósito, con número */
export function metasParaGuardarLote(m: Record<string, string>, p: Proposito, llegada?: Llegada | null): MetasLote | null {
  const out: MetasLote = {}
  for (const d of metasDe(p, llegada)) {
    const n = Number(String(m[d.k] ?? '').replace(',', '.'))
    if (m[d.k] !== undefined && String(m[d.k]).trim() !== '' && Number.isFinite(n)) out[d.k] = n
  }
  return Object.keys(out).length ? out : null
}

/**
 * Lo que la guía de la línea (y las fechas del lote) proponen para cada meta. Lo
 * usan Registrar aves, que crea el lote con estas metas (CB-78), y el botón Metas,
 * que las muestra al lado (CB-77).
 */
export function metasSugeridas(o: {
  guia: { pico?: { pct?: number | null } | null; pesoHuevo?: number | null; consumoPostura?: number | null; huevosAve?: Record<number, number | null> | null } | null
  proposito: Proposito
  semanaFinProduccion: number
  semanasProduccion?: number | null
  semanaSalida?: number | null
  aves?: number | null
}): Partial<Record<ClaveMeta, number>> {
  const { guia } = o
  const r: Partial<Record<ClaveMeta, number | null | undefined>> = {
    pico: guia?.pico?.pct, pesoHuevo: guia?.pesoHuevo,
    // El consumo de la guía es el de postura: no sirve de meta para pollas de levante
    consumo: o.proposito === 'venta_levante' ? undefined : guia?.consumoPostura,
    huevosAve: guia?.huevosAve?.[o.semanaFinProduccion] ?? guia?.huevosAve?.[80],
    semanasCiclo: o.semanasProduccion ?? undefined, semanaVenta: o.semanaSalida ?? undefined, avesVender: o.aves || undefined,
  }
  return Object.fromEntries(Object.entries(r).filter(([, v]) => v != null && Number.isFinite(Number(v)))
    .map(([k, v]) => [k, Math.round(Number(v) * 10) / 10])) as Partial<Record<ClaveMeta, number>>
}

/** Lista de chequeo antes de vender (José); cada finca agrega los suyos en Datos de la finca */
export const CHECKLIST_VENTA = [
  'Ayuno antes del transporte',
  'Vacunas al día',
  'Sin medicamentos en tiempo de retiro',
  'Pesaje y uniformidad del lote',
  'Papeles del ICA (guía de movilización)',
  'Cargue en horas frescas (evitar el calor)',
  'Precio negociado y comprador confirmado',
]

export function checklistVenta(cfg: ConfigAves): string[] {
  return [...CHECKLIST_VENTA, ...cfg.checklistVentaPropio]
}

/**
 * Las tareas que deja programadas un lote nuevo (luego llegan por WhatsApp):
 * preparar el galpón antes de la postura, preparar la venta con su lista de
 * chequeo y hacer el vacío sanitario cuando salen las aves.
 */
export function recordatoriosDelLote(p: {
  galpon: string
  proposito: Proposito
  llegada: Llegada
  fechaPostura: string | null
  fechaSalida: string | null
  cfg: ConfigAves
  hoy: string
}): { fecha: string; descripcion: string; prioridad: 'normal' | 'alta'; notas: string }[] {
  const out: { fecha: string; descripcion: string; prioridad: 'normal' | 'alta'; notas: string }[] = []
  const nota = '(Programada por la app al registrar las aves; los días se cambian en Datos de la finca.)'
  if (p.llegada !== 'en_postura' && p.proposito !== 'venta_levante' && p.fechaPostura) {
    const f = sumarDias(p.fechaPostura, -7 * p.cfg.avisoPosturaSemanas)
    if (f >= p.hoy) out.push({ fecha: f, prioridad: 'normal', descripcion: `Preparar ${p.galpon} para la postura`, notas: `Se espera que empiecen a poner hacia el ${p.fechaPostura}: nidos, luz y alimento de postura. ${nota}` })
  }
  if (p.fechaSalida) {
    const vende = p.proposito !== 'ciclo_completo'
    const f = sumarDias(p.fechaSalida, -p.cfg.avisoVentaDias)
    if (f >= p.hoy) out.push({
      fecha: f, prioridad: 'alta',
      descripcion: vende ? `Preparar la venta de ${p.galpon}` : `Preparar la venta de las aves de descarte de ${p.galpon}`,
      notas: `Salida el ${p.fechaSalida}. Lista de chequeo: ${checklistVenta(p.cfg).join(' · ')}. ${nota}`,
    })
    out.push({ fecha: sumarDias(p.fechaSalida, 1), prioridad: 'normal', descripcion: `Vacío sanitario de ${p.galpon}`, notas: `Limpieza, desinfección, control de roedores e insectos y cambio de cama. Anótalo en el galpón. ${nota}` })
  }
  return out
}
