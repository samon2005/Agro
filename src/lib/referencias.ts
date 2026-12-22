import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { aFechaLocal } from '@/lib/fechas'

export type LineaReferencia = Database['public']['Tables']['lineas_referencia']['Row']
export type FilaReferencia = Database['public']['Tables']['referencia_semanal']['Row']

const MS_DIA = 24 * 60 * 60 * 1000

/** Líneas de ponedoras que se ofrecen al registrar un lote */
export const LINEAS_PONEDORAS = ['Lohmann Brown', 'Isa Brown', 'Hy-Line Brown', 'Bovans Brown', 'Babcock B-380', 'Otra']

/**
 * Las líneas genéticas de la finca: las que marcó en «Configurar»; si no ha marcado, las de sus galpones;
 * y si todavía no tiene aves, todas. En las pantallas no salen líneas que la finca no usa.
 */
export function lineasDeLaFinca(marcadas: string[] | null | undefined, deGalpones: (string | null | undefined)[]): string[] {
  if (marcadas && marcadas.length > 0) return marcadas
  const usadas = [...new Set(deGalpones.filter((x): x is string => !!x))]
  return usadas.length > 0 ? usadas : LINEAS_PONEDORAS
}

/**
 * Semana de vida de las aves en una fecha, como la leen las guías de las líneas
 * (CB-101): días de edad ÷ 7, redondeando hacia arriba, con mínimo 1. La semana 1
 * son los días 0 a 7, la 16 los días 106 a 112 y la 17 desde el 113. Así, un
 * lote que llega con 16 semanas (112 días) está en la semana 16 de la guía.
 */
export function semanaDeVida(fechaNacimiento: string | null, fecha: string): number | null {
  if (!fechaNacimiento) return null
  const dias = Math.round((new Date(fecha + 'T00:00:00').getTime() - new Date(fechaNacimiento + 'T00:00:00').getTime()) / MS_DIA)
  if (dias < 0) return null
  return Math.max(1, Math.ceil(dias / 7))
}

/**
 * La fecha de nacimiento a partir de la edad con que llegaron. Se guarda la fecha
 * y no la edad, para que la edad avance sola con los días.
 */
export function nacimientoDesdeEdad(fechaEntrada: string, semanasCumplidas: number): string {
  const d = new Date(fechaEntrada + 'T00:00:00')
  d.setDate(d.getDate() - Math.round(semanasCumplidas * 7))
  return aFechaLocal(d)
}

/** Cómo se escribe la edad al llegar: hay pollitas que llegan de días y pollas de semanas. */
export type UnidadEdad = 'dias' | 'semanas'

/** La edad al llegar, en días o semanas, pasada a semanas (puede tener decimales). */
export function edadASemanas(valor: number, unidad: UnidadEdad): number {
  return unidad === 'dias' ? valor / 7 : valor
}

/**
 * La edad con que llegaron, para mostrarla al editar: en semanas si son semanas
 * cerradas, en días si no (pollitas de 3 días, por ejemplo).
 */
export function edadAlLlegar(fechaNacimiento: string | null, fechaEntrada: string): { valor: string; unidad: UnidadEdad } {
  if (!fechaNacimiento) return { valor: '', unidad: 'semanas' }
  const dias = Math.round((new Date(fechaEntrada + 'T00:00:00').getTime() - new Date(fechaNacimiento + 'T00:00:00').getTime()) / MS_DIA)
  if (dias < 0) return { valor: '', unidad: 'semanas' }
  return dias % 7 === 0 ? { valor: String(dias / 7), unidad: 'semanas' } : { valor: String(dias), unidad: 'dias' }
}

/** El primer día de la `semana` de vida (CB-101: la semana s empieza en el día 7·(s−1) + 1). */
export function fechaDeSemanaDeVida(fechaNacimiento: string, semana: number): string {
  const d = new Date(fechaNacimiento + 'T00:00:00')
  if (semana > 1) d.setDate(d.getDate() + (semana - 1) * 7 + 1)
  return aFechaLocal(d)
}

/** Las líneas que puede usar una finca: las generales y sus propias copias. */
export async function cargarLineasReferencia(supabase: SupabaseClient<Database>, fincaId: string): Promise<LineaReferencia[]> {
  const { data } = await supabase
    .from('lineas_referencia')
    .select('*')
    .or(`finca_id.is.null,finca_id.eq.${fincaId}`)
    .eq('especie', 'aves_ponedoras')
    .order('nombre')
  return data ?? []
}

/** La tabla semana a semana de una referencia, indexada por semana de vida. */
export async function cargarReferencia(supabase: SupabaseClient<Database>, lineaId: string): Promise<Map<number, FilaReferencia>> {
  const { data } = await supabase.from('referencia_semanal').select('*').eq('linea_id', lineaId).order('semana')
  return new Map((data ?? []).map(f => [f.semana, f]))
}

const normalizar = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * La referencia que corresponde a una línea genética por su nombre. Si la finca
 * tiene su propia copia de esa línea, se prefiere la copia.
 */
export function referenciaParaLinea(lineas: LineaReferencia[], lineaGenetica: string | null): LineaReferencia | null {
  if (!lineaGenetica) return null
  const buscada = normalizar(lineaGenetica)
  if (!buscada) return null
  const coincide = (l: LineaReferencia) => {
    const n = normalizar(l.nombre)
    return n.startsWith(buscada) || buscada.startsWith(n)
  }
  return lineas.find(l => l.finca_id != null && coincide(l))
    ?? lineas.find(l => l.finca_id == null && coincide(l))
    ?? null
}

/**
 * CB-156: las guías registradas de una línea: la oficial primero y, después, las propias de la finca
 * que se hicieron a partir de ella (el Banco de Guías).
 */
export function guiasDeLinea(lineas: LineaReferencia[], lineaGenetica: string | null): LineaReferencia[] {
  const oficial = referenciaParaLinea(lineas.filter(l => l.finca_id == null), lineaGenetica)
  if (!oficial) return []
  return [oficial, ...lineas.filter(l => l.finca_id != null && l.basada_en === oficial.id).sort((a, b) => a.nombre.localeCompare(b.nombre))]
}

/**
 * La guía activa de una línea (CB-144 y CB-155): la que la finca dejó activa en el Banco de Guías; si no
 * hay, la que más usan sus galpones; y si tampoco, la guía oficial.
 */
export function guiaActivaDeLinea(
  lineas: LineaReferencia[], activas: string[] | null | undefined,
  galpones: { linea_genetica: string | null; referencia_id: string | null; estado: string }[], lineaGenetica: string | null,
): LineaReferencia | null {
  const guias = guiasDeLinea(lineas, lineaGenetica)
  if (guias.length === 0) return null
  const marcada = guias.find(g => activas?.includes(g.id))
  if (marcada) return marcada
  const usos = new Map<string, number>()
  for (const g of galpones) {
    if (g.estado === 'finalizado' || g.estado === 'vendido' || !g.referencia_id || g.linea_genetica !== lineaGenetica) continue
    usos.set(g.referencia_id, (usos.get(g.referencia_id) ?? 0) + 1)
  }
  // Si dos guías empatan gana la propia de la finca: así todas las pantallas dicen la misma
  const usadas = guias.filter(g => usos.has(g.id))
    .sort((a, b) => usos.get(b.id)! - usos.get(a.id)! || Number(!!b.finca_id) - Number(!!a.finca_id) || a.nombre.localeCompare(b.nombre))
  return usadas[0] ?? guias[0]
}

/**
 * CB-160: la guía que de verdad está activa en la línea (la que la finca dejó activa o la que usan sus
 * galpones). Si no hay ninguna, null: no se cae a la oficial.
 */
export function guiaEnUsoDeLinea(...datos: Parameters<typeof guiaActivaDeLinea>): LineaReferencia | null {
  const [, activas, galpones, linea] = datos
  const g = guiaActivaDeLinea(...datos)
  if (!g) return null
  const usada = galpones.some(x => x.estado !== 'finalizado' && x.estado !== 'vendido' && x.linea_genetica === linea && x.referencia_id === g.id)
  return activas?.includes(g.id) || usada ? g : null
}

const medio = (a: number | null, b: number | null) => {
  if (a == null && b == null) return null
  if (a == null) return Number(b)
  if (b == null) return Number(a)
  return (Number(a) + Number(b)) / 2
}

export interface Esperado {
  postura: number | null
  posturaMin: number | null
  posturaMax: number | null
  pesoAve: number | null
  pesoAveMin: number | null
  pesoAveMax: number | null
  consumo: number | null
  pesoHuevo: number | null
}

/** Lo esperado en una semana de vida: el punto medio de cada rango de la guía. */
export function esperadoDeSemana(ref: Map<number, FilaReferencia>, semana: number | null): Esperado | null {
  if (semana == null) return null
  const f = ref.get(semana)
  if (!f) return null
  const n = (v: number | null) => (v == null ? null : Number(v))
  return {
    postura: medio(f.postura_min, f.postura_max),
    posturaMin: n(f.postura_min),
    posturaMax: n(f.postura_max),
    pesoAve: medio(f.peso_ave_min_g, f.peso_ave_max_g),
    pesoAveMin: n(f.peso_ave_min_g),
    pesoAveMax: n(f.peso_ave_max_g),
    consumo: medio(f.consumo_min_g, f.consumo_max_g),
    pesoHuevo: medio(f.peso_huevo_min_g, f.peso_huevo_max_g),
  }
}

/**
 * Mortalidad que la guía espera entre la semana en que entraron las aves y
 * `semana`, en % de las que entraron. Las guías publican la acumulada desde su
 * propio punto de partida, y algunas vuelven a contar al empezar la postura (la
 * cifra baja de una semana a la otra): ese salto se toma como un nuevo conteo.
 */
export function mortalidadEsperadaDesde(ref: Map<number, FilaReferencia>, semanaEntrada: number, semana: number): number | null {
  if (semana < semanaEntrada) return null
  let total = 0
  let alguna = false
  for (let w = semanaEntrada; w <= semana; w++) {
    const actual = ref.get(w)?.mortalidad_acum_pct
    if (actual == null) continue
    const previa = ref.get(w - 1)?.mortalidad_acum_pct
    const a = Number(actual)
    const p = previa == null ? 0 : Number(previa)
    total += a >= p ? a - p : a
    alguna = true
  }
  return alguna ? total : null
}

/**
 * La primera semana de vida en que la guía espera postura (≥ 5 %): sirve para
 * estimar cuándo empiezan a poner unas pollas.
 */
export function semanaInicioPostura(ref: Map<number, FilaReferencia>): number | null {
  for (const [semana, f] of [...ref.entries()].sort((a, b) => a[0] - b[0])) {
    const p = medio(f.postura_min, f.postura_max)
    if (p != null && p >= 5) return semana
  }
  return null
}

/** Diferencia de lo real contra lo esperado, en % del esperado. */
export function desvioPct(real: number | null, esperado: number | null): number | null {
  if (real == null || esperado == null || esperado === 0) return null
  return ((real - esperado) / esperado) * 100
}

export type EstadoComparacion = 'ok' | 'atento' | 'alerta'

/**
 * Qué tan lejos está un valor real del rango de la guía. Dentro del rango (o
 * mejor, si `mejorArriba`) está bien; hasta `tolerancia` % por fuera, atento;
 * más allá, alerta. Son señales para mirar, no un veredicto.
 */
export function compararConRango(
  real: number | null,
  min: number | null,
  max: number | null,
  opciones: { mejorArriba?: boolean; tolerancia?: number } = {},
): EstadoComparacion | null {
  if (real == null || (min == null && max == null)) return null
  const lo = min ?? max!
  const hi = max ?? min!
  const tol = (opciones.tolerancia ?? 5) / 100
  if (real >= lo && (opciones.mejorArriba || real <= hi)) return 'ok'
  const desvio = real < lo ? (lo - real) / lo : (real - hi) / hi
  return desvio <= tol ? 'atento' : 'alerta'
}

/** Mortalidad acumulada real contra la esperada: por encima en más de 1 punto ya es alerta. */
export function compararMortalidad(real: number | null, esperada: number | null): EstadoComparacion | null {
  if (real == null || esperada == null) return null
  const exceso = real - esperada
  if (exceso <= 0.25) return 'ok'
  return exceso <= 1 ? 'atento' : 'alerta'
}
