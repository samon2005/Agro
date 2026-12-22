import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { fechaDeSemanaDeVida } from '@/lib/referencias'

export type FaseAlimento = Database['public']['Tables']['fases_alimento']['Row']
export type CategoriaFase = FaseAlimento['categoria']

export const CATEGORIAS_FASE: { v: CategoriaFase; t: string }[] = [
  { v: 'preinicio', t: 'Pre-inicio' },
  { v: 'iniciacion', t: 'Iniciación' },
  { v: 'crecimiento', t: 'Crecimiento' },
  { v: 'desarrollo', t: 'Desarrollo' },
  { v: 'prepostura', t: 'Pre-postura' },
  { v: 'postura', t: 'Postura' },
]

export const CATEGORIA_FASE_LABEL = Object.fromEntries(CATEGORIAS_FASE.map(c => [c.v, c.t])) as Record<CategoriaFase, string>

/** El nombre de una etapa: el del sistema o, si la finca la creó, tal como la escribió */
export const nombreEtapa = (v: string) => CATEGORIA_FASE_LABEL[v] ?? v

/**
 * CB-127: cada tipo de alimento tiene su color en toda la app (el mismo en todas las fincas).
 * `chip` es el sombreado suave (listas, bodega, consumos) y `barra` el color lleno (línea de tiempo del programa).
 */
export const COLOR_TIPO_ALIMENTO: Record<string, { chip: string; barra: string }> = {
  preinicio: { chip: 'bg-orange-100 text-orange-800', barra: 'bg-orange-400' },
  iniciacion: { chip: 'bg-amber-100 text-amber-800', barra: 'bg-amber-400' },
  crecimiento: { chip: 'bg-green-100 text-green-800', barra: 'bg-green-500' },
  desarrollo: { chip: 'bg-sky-100 text-sky-800', barra: 'bg-sky-500' },
  prepostura: { chip: 'bg-violet-100 text-violet-800', barra: 'bg-violet-500' },
  postura: { chip: 'bg-rose-100 text-rose-800', barra: 'bg-rose-500' },
}
const SIN_COLOR = { chip: 'bg-gray-100 text-gray-700', barra: 'bg-gray-400' }
export const colorDeTipo = (categoria: string | null | undefined) => (categoria && COLOR_TIPO_ALIMENTO[categoria]) || SIN_COLOR

/**
 * CB-127: los tipos que ofrece «+ Alimento» salen del programa de alimentación que usa la finca
 * (el de la referencia de sus galpones). Sin programa todavía, salen todos los tipos de fase.
 */
export async function cargarTiposDelPrograma(supabase: SupabaseClient<Database>, fincaId: string): Promise<CategoriaFase[]> {
  const [{ data: lotes }, { data: propios }] = await Promise.all([
    supabase.from('lotes_aves').select('referencia_id').eq('finca_id', fincaId).not('referencia_id', 'is', null),
    supabase.from('lineas_referencia').select('id').eq('finca_id', fincaId),
  ])
  // Los de los galpones y los programas que la finca creó
  const ids = [...new Set([...(lotes ?? []).map(l => l.referencia_id), ...(propios ?? []).map(l => l.id)].filter((x): x is string => !!x))]
  if (ids.length === 0) return CATEGORIAS_FASE.map(c => c.v)
  const { data: fases } = await supabase.from('fases_alimento').select('categoria').in('linea_id', ids)
  const hay = new Set((fases ?? []).map(f => f.categoria))
  const delSistema = CATEGORIAS_FASE.map(c => c.v)
  // Primero las del sistema, en su orden, y después las que creó la finca
  const tipos = [...delSistema.filter(v => hay.has(v)), ...[...hay].filter(v => !delSistema.includes(v))]
  return tipos.length ? tipos : CATEGORIAS_FASE.map(c => c.v)
}

/** «Iniciación (Starter)» se lee «Iniciación»: el nombre en inglés de la guía no se muestra */
export const faseEnEspanol = (nombre: string) => nombre.replace(/\s*\((starter|grower|developer|pre-?lay(er)?|peaking|layer)\s*\d*\)/i, '').trim()

/** Las fases de una referencia, en orden. */
export async function cargarFases(supabase: SupabaseClient<Database>, lineaId: string): Promise<FaseAlimento[]> {
  const { data } = await supabase.from('fases_alimento').select('*').eq('linea_id', lineaId).order('orden')
  return (data ?? []).map(f => ({ ...f, nombre: faseEnEspanol(f.nombre) }))
}

const n = (v: number | null) => (v == null ? null : Number(v))

export interface FaseSugerida {
  fase: FaseAlimento
  /** Con qué se decidió: la edad (levante) o la postura del lote */
  por: 'edad' | 'pico' | 'postura'
  siguiente: FaseAlimento | null
  /** Desde cuándo toca la siguiente, si va por edad */
  cambioDesde: string | null
  /** Lo que dice el peso del último pesaje, si cambia la lectura por edad */
  notaPeso: string | null
}

/**
 * La fase de alimento que le corresponde al lote. En levante, por su semana de
 * vida (y el peso, que es lo que la guía usa para cambiar de dieta); en
 * producción, por su propia postura: en pico mientras no caiga más de lo que dice
 * la fase, y luego por el % de la última semana. Es una sugerencia, no una orden.
 */
export function faseSugerida(
  fases: FaseAlimento[],
  ctx: {
    vida: number | null
    enPostura: boolean
    fechaNacimiento: string | null
    /** % de postura de cada semana de producción, de la primera a la última */
    posturas: (number | null)[]
    pesoG: number | null
  },
): FaseSugerida | null {
  const ordenadas = [...fases].sort((a, b) => a.orden - b.orden)
  const levante = ordenadas.filter(f => f.categoria !== 'postura' && f.desde_semana != null)
  const produccion = ordenadas.filter(f => f.categoria === 'postura')
  const siguienteDe = (f: FaseAlimento) => ordenadas[ordenadas.indexOf(f) + 1] ?? null

  // La fase que cubre la semana de vida (o la más cercana si la edad se sale de todas)
  const porEdad = (lista: FaseAlimento[], vida: number) => lista.find(f => vida >= f.desde_semana! && vida <= (f.hasta_semana ?? 120))
    ?? (vida < lista[0].desde_semana! ? lista[0] : lista[lista.length - 1])

  if (!ctx.enPostura) {
    if (levante.length === 0 || ctx.vida == null) return null
    const vida = ctx.vida
    const fase = porEdad(levante, vida)
    const siguiente = siguienteDe(fase)
    const cambioDesde = siguiente?.desde_semana != null && ctx.fechaNacimiento
      ? fechaDeSemanaDeVida(ctx.fechaNacimiento, siguiente.desde_semana)
      : null

    let notaPeso: string | null = null
    const pesoCambio = n(fase.peso_cambio_g)
    if (ctx.pesoG != null && pesoCambio != null && siguiente) {
      // La guía cambia por peso, pero nunca más de una semana antes de la edad de la siguiente
      const yaPuede = siguiente.desde_semana == null || vida >= siguiente.desde_semana - 1
      if (ctx.pesoG >= pesoCambio && yaPuede) {
        notaPeso = `Con ${Math.round(ctx.pesoG)} g ya alcanzó el peso de cambio (${Math.round(pesoCambio)} g): puede pasar a ${siguiente.nombre}.`
      } else if (ctx.pesoG < pesoCambio && fase.hasta_semana != null && vida >= fase.hasta_semana) {
        notaPeso = `Con ${Math.round(ctx.pesoG)} g todavía no llega al peso de cambio (${Math.round(pesoCambio)} g): la guía cambia la dieta por peso, no solo por edad.`
      }
    }
    return { fase, por: 'edad', siguiente, cambioDesde, notaPeso }
  }

  if (produccion.length === 0) return null

  // Fases de producción por edad (como las de Lohmann: fase 1 hasta ~50 semanas, fase 2 hasta ~70…)
  const produccionPorEdad = produccion.filter(f => f.desde_semana != null)
  if (produccionPorEdad.length === produccion.length) {
    // Sin la edad no se puede ubicar: mejor no sugerir que sugerir mal
    if (ctx.vida == null) return null
    const fase = porEdad(produccionPorEdad, ctx.vida)
    const siguiente = siguienteDe(fase)
    const cambioDesde = siguiente?.desde_semana != null && ctx.fechaNacimiento
      ? fechaDeSemanaDeVida(ctx.fechaNacimiento, siguiente.desde_semana)
      : null
    return { fase, por: 'edad', siguiente, cambioDesde, notaPeso: null }
  }

  const reales = ctx.posturas.filter((p): p is number => p != null && Number.isFinite(p))
  if (reales.length === 0) return { fase: produccion[0], por: 'postura', siguiente: siguienteDe(produccion[0]), cambioDesde: null, notaPeso: null }

  const pico = Math.max(...reales)
  const ultima = reales[reales.length - 1]
  const faseDePico = produccion.find(f => f.bajo_pico != null)
  if (faseDePico && ultima >= pico - Number(faseDePico.bajo_pico)) {
    return { fase: faseDePico, por: 'pico', siguiente: siguienteDe(faseDePico), cambioDesde: null, notaPeso: null }
  }
  const porNivel = produccion.filter(f => f.postura_min != null)
  const fase = porNivel.find(f => ultima >= Number(f.postura_min)) ?? porNivel[porNivel.length - 1] ?? produccion[produccion.length - 1]
  return { fase, por: 'postura', siguiente: siguienteDe(fase), cambioDesde: null, notaPeso: null }
}

/**
 * Cómo se clasifica un alimento de ponedoras en el catálogo: con las fases del
 * programa, más las clases que ya existían (levante general, pollitas, otros).
 */
export const CATEGORIAS_ALIMENTO_AVES: { value: string; label: string }[] = [
  ...CATEGORIAS_FASE.map(c => ({ value: c.v as string, label: c.t })),
  { value: 'levante', label: 'Levante (general)' },
  { value: 'pollitas_ponedoras', label: 'Pollitas ponedoras' },
  { value: 'otros', label: 'Otros' },
]

/** ¿El alimento sirve para la fase? Un "levante" general sirve para cualquier fase de levante. */
export function alimentoSirveParaFase(categoriaAlimento: string | null, fase: CategoriaFase): boolean | null {
  if (!categoriaAlimento || categoriaAlimento === 'otros' || categoriaAlimento === 'pollitas_ponedoras') return null
  if (categoriaAlimento === 'levante') return fase !== 'postura' && fase !== 'prepostura'
  return categoriaAlimento === fase
}
