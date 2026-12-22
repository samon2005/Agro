import { VACUNAS_INICIALES } from '@/lib/vacunas'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * El ítem de inventario con el huevo en bodega de un galpón. Su saldo lo lleva la
 * base (huevos puestos menos vendidos, migración 056): aquí solo se lee.
 */
export function nombreItemHuevos(nombreLote: string): string {
  return `Huevos — ${nombreLote}`
}

/** Stock de un alimento de aves: lo que entró menos lo que se comieron los galpones. */
export interface StockAlimentoAves {
  tipo_alimento_id: string
  finca_id: string
  nombre: string
  peso_bulto_kg: number
  bultos_entrados: number
  kg_consumidos: number
  bultos_consumidos: number
  bultos_disponibles: number
  ultima_entrada: string | null
  activo_en_algun_lote: boolean
}

/**
 * Rehace el stock de alimento de la finca: bultos que entraron menos los kg que
 * se consumieron, día por día, según lo registrado. Al ser una cuenta y no un
 * descuento, corregir o borrar un día deja el stock bien sin arrastrar errores.
 * Se llama al abrir las pantallas y después de tocar entradas, consumo o días.
 */
export async function recalcularStockAlimentoAves(supabase: SupabaseClient<Database>, fincaId: string): Promise<void> {
  if (!fincaId) return
  await (supabase as unknown as SupabaseClient).rpc('recalcular_stock_alimento_aves', { p_finca: fincaId })
}

/** Lo que hay y lo que se ha consumido de cada alimento de la finca. */
export async function leerStockAlimentoAves(
  supabase: SupabaseClient<Database>,
  fincaId: string,
): Promise<StockAlimentoAves[]> {
  if (!fincaId) return []
  const { data } = await (supabase as unknown as SupabaseClient)
    .from('stock_alimento_aves')
    .select('*')
    .eq('finca_id', fincaId)
  return ((data ?? []) as StockAlimentoAves[]).map(s => ({
    ...s,
    peso_bulto_kg: Number(s.peso_bulto_kg),
    bultos_entrados: Number(s.bultos_entrados),
    kg_consumidos: Number(s.kg_consumidos),
    bultos_consumidos: Number(s.bultos_consumidos),
    bultos_disponibles: Number(s.bultos_disponibles),
  }))
}

/** Un tramo de consumo: lo que rigió desde un día hasta que se registró otro. */
export interface TramoConsumo {
  desde: string
  hasta: string
  kgDia: number
  dias: number
  kgTotal: number
}

/**
 * El historial de consumo de un galpón. Cada consumo registrado rige desde su
 * día hasta que se registre otro, y el último sigue rigiendo hasta hoy mientras
 * el galpón esté en pie. Sirve para ver de dónde sale cada kilo descontado.
 */
export function tramosDeConsumo(
  registros: { fecha: string; alimento_kg: number | string }[],
  hoy: string,
  sigueActivo = true,
): TramoConsumo[] {
  const conConsumo = registros
    .map(r => ({ fecha: r.fecha, kg: Number(r.alimento_kg) || 0 }))
    .filter(r => r.kg > 0)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))

  return conConsumo.map((r, i) => {
    const siguiente = conConsumo[i + 1]?.fecha
    // El último tramo llega hasta hoy si el galpón sigue comiendo
    const finExclusivo = siguiente ?? (sigueActivo ? sumarDias(hoy, 1) : sumarDias(r.fecha, 1))
    const dias = Math.max(0, diasEntre(r.fecha, finExclusivo))
    return {
      desde: r.fecha,
      hasta: sumarDias(finExclusivo, -1),
      kgDia: r.kg,
      dias,
      kgTotal: r.kg * dias,
    }
  }).reverse()
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(fecha + 'T00:00:00')
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round(
    (new Date(hasta + 'T00:00:00').getTime() - new Date(desde + 'T00:00:00').getTime()) / 86400000,
  )
}

/**
 * Junta los registros seguidos del mismo galpón que comieron lo mismo:
 * «115 kg al día, del 1 al 30» en vez de treinta renglones iguales.
 * Recibe los registros de cualquier orden y los devuelve del más nuevo al más viejo.
 */
export function agruparConsumos<T extends { fecha: string; lote_id?: string; alimento_kg: number | string; tipo_alimento_id: string | null; consumo_hasta?: string | null }>(
  registros: T[],
): { clave: string; desde: string; hasta: string; rige: string | null; registros: T[] }[] {
  const abiertos = new Map<string, { clave: string; desde: string; hasta: string; rige: string | null; registros: T[] }>()
  const grupos: { clave: string; desde: string; hasta: string; rige: string | null; registros: T[] }[] = []
  for (const r of [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const lote = r.lote_id ?? ''
    const actual = abiertos.get(lote)
    const previo = actual?.registros[0]
    if (actual && previo && previo.tipo_alimento_id === r.tipo_alimento_id && Math.abs(Number(previo.alimento_kg) - Number(r.alimento_kg)) < 0.05) {
      actual.registros.unshift(r)
      actual.hasta = r.fecha
      actual.rige = r.consumo_hasta ?? actual.rige
      continue
    }
    const nuevo = { clave: `${lote}-${r.fecha}`, desde: r.fecha, hasta: r.fecha, rige: r.consumo_hasta ?? null, registros: [r] }
    abiertos.set(lote, nuevo)
    grupos.push(nuevo)
  }
  return grupos.sort((a, b) => b.hasta.localeCompare(a.hasta))
}

/** Un tramo de consumo de un galpón, con el alimento que se comió. */
export interface TramoConsumoFinca extends TramoConsumo {
  loteId: string
  tipoAlimentoId: string
}

/**
 * Los tramos de consumo de toda la finca. Sigue la misma regla que el stock de la
 * base: en cada galpón, cada consumo registrado rige hasta el siguiente registro;
 * el último llega hasta hoy si el galpón sigue con aves, o solo cuenta su día si
 * el galpón ya cerró. Así el movimiento de bultos cuadra con el stock.
 */
export function tramosConsumoFinca(
  registros: { lote_id: string; fecha: string; alimento_kg: number | string; tipo_alimento_id: string | null }[],
  lotesVivos: Set<string>,
  hoy: string,
): TramoConsumoFinca[] {
  const porLote = new Map<string, { fecha: string; kg: number; tipo: string }[]>()
  for (const r of registros) {
    const kg = Number(r.alimento_kg) || 0
    if (kg <= 0 || !r.tipo_alimento_id) continue
    const lista = porLote.get(r.lote_id) ?? []
    lista.push({ fecha: r.fecha, kg, tipo: r.tipo_alimento_id })
    porLote.set(r.lote_id, lista)
  }

  const tramos: TramoConsumoFinca[] = []
  for (const [loteId, lista] of porLote) {
    lista.sort((a, b) => a.fecha.localeCompare(b.fecha))
    lista.forEach((r, i) => {
      const siguiente = lista[i + 1]?.fecha
      const finExclusivo = siguiente ?? (lotesVivos.has(loteId) ? sumarDias(hoy, 1) : sumarDias(r.fecha, 1))
      const dias = Math.max(0, diasEntre(r.fecha, finExclusivo))
      tramos.push({
        loteId,
        tipoAlimentoId: r.tipo,
        desde: r.fecha,
        hasta: sumarDias(finExclusivo, -1),
        kgDia: r.kg,
        dias,
        kgTotal: r.kg * dias,
      })
    })
  }
  return tramos
}

/**
 * CB-24: el Inventario es solo de equipos, objetos, fármacos e insumos. El huevo
 * se lleva en Huevos de la finca y el alimento en Alimento: sus filas siguen en la
 * tabla (las mueve la base) pero no se muestran ni cuentan para el stock bajo.
 */
export const CATEGORIAS_FUERA_DE_INVENTARIO = ['alimento', 'huevos']

export function normalizaCategoria(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

export function esDeInventario(fila: object): boolean {
  // Sirve para cualquier consulta del inventario que traiga estas columnas
  const i = fila as {
    inventario_categorias?: { nombre?: string } | { nombre?: string }[] | null
    tipo_alimento_aves_id?: string | null
    tipo_alimento_cerdos_id?: string | null
    tipo_alimento_pollo_id?: string | null
  }
  if (i.tipo_alimento_aves_id || i.tipo_alimento_cerdos_id || i.tipo_alimento_pollo_id) return false
  const c = Array.isArray(i.inventario_categorias) ? i.inventario_categorias[0] : i.inventario_categorias
  const cat = c?.nombre ? normalizaCategoria(c.nombre) : ''
  return !CATEGORIAS_FUERA_DE_INVENTARIO.includes(cat)
}

/**
 * CB-108: las categorías fijas del Inventario y los campos que pide cada una.
 * Equipos se lleva aparte, con su propio formulario (CB-25).
 * - 'si': se pide; 'opcional': sale y puede quedar vacío; 'no': no sale ni avisa.
 */
export type ModoCampo = 'si' | 'opcional' | 'no'
export type CampoInventario = 'stock_minimo' | 'vencimiento' | 'fecha_compra'
export type CamposCategoria = Record<CampoInventario, ModoCampo>

export const CATEGORIAS_FIJAS: { nombre: string; ejemplos: string; campos: CamposCategoria }[] = [
  { nombre: 'Fármacos', ejemplos: 'vacunas, antibióticos, vitaminas', campos: { stock_minimo: 'opcional', vencimiento: 'si', fecha_compra: 'si' } },
  { nombre: 'Desinfectantes', ejemplos: 'desinfectantes, cal, insecticidas, rodenticidas', campos: { stock_minimo: 'opcional', vencimiento: 'si', fecha_compra: 'opcional' } },
  { nombre: 'Empaque', ejemplos: 'bandejas, cubetas, cartones, cajas, bolsas, etiquetas', campos: { stock_minimo: 'opcional', vencimiento: 'no', fecha_compra: 'opcional' } },
  { nombre: 'Insumos generales', ejemplos: 'cama, gas, dotación y EPP, aseo, repuestos', campos: { stock_minimo: 'opcional', vencimiento: 'opcional', fecha_compra: 'opcional' } },
]

export const NOMBRES_CAMPO: Record<CampoInventario, string> = {
  stock_minimo: 'Stock mínimo',
  vencimiento: 'Fecha de vencimiento',
  fecha_compra: 'Fecha de compra',
}

/**
 * Los campos de una categoría: las fijas, según la lista de arriba; las propias de
 * la finca, los que se marcaron al crearlas (todos opcionales). Sin categoría, nada.
 */
export function camposDeCategoria(nombre: string | null | undefined, campos?: string[] | null): CamposCategoria {
  const clave = nombre ? normalizaCategoria(nombre) : ''
  const fija = CATEGORIAS_FIJAS.find(c => normalizaCategoria(c.nombre) === (clave === 'medicamentos' ? 'farmacos' : clave))
  if (fija) return fija.campos
  const marcados = new Set(campos ?? [])
  const modo = (c: CampoInventario): ModoCampo => (marcados.has(c) ? 'opcional' : 'no')
  return { stock_minimo: modo('stock_minimo'), vencimiento: modo('vencimiento'), fecha_compra: modo('fecha_compra') }
}

// ───────── CB-111, CB-113 y CB-114: Inventario conectado con Finanzas y con las vacunas ─────────

/** Cantidad por precio: el total de una compra, sin decimales de más */
export function totalCompra(cantidad: number, precioUnitario: number): number {
  return Math.round(cantidad * precioUnitario)
}

/** El precio de cada unidad si se conoce el total: 45.000 entre 100 = 450 */
export function precioDeCompra(cantidad: number, total: number): number {
  return cantidad > 0 ? Math.round((total / cantidad) * 100) / 100 : 0
}

export interface CompraInventario {
  inventarioId: string
  cantidad: number
  fecha: string
  /** Sin precio (quien no ve dinero): la compra queda con "falta el costo" y Finanzas no la cuenta */
  precioUnitario: number | null
  costoTotal: number | null
  proveedor: string | null
  usuarioId: string | null
  motivo?: string
}

/**
 * Registra una compra (entrada de stock). La base sube el stock y, si trae costo,
 * lo manda a Finanzas → Costos en la fecha de la compra (migración 118).
 */
export async function registrarCompra(supabase: SupabaseClient<Database>, c: CompraInventario): Promise<string | null> {
  const { error } = await supabase.from('movimientos_inventario').insert({
    inventario_id: c.inventarioId,
    tipo: 'entrada',
    cantidad: c.cantidad,
    motivo: c.motivo ?? 'Compra',
    fecha: c.fecha,
    usuario_id: c.usuarioId,
    precio_unitario: c.precioUnitario,
    costo_total: c.costoTotal,
    proveedor: c.proveedor,
  })
  return error ? error.message : null
}

/** El nombre sin tildes ni mayúsculas, para reconocer la misma vacuna escrita distinto */
export const claveVacuna = (nombre: string) => normalizaCategoria(nombre)

/**
 * CB-114: la vacuna del Inventario y la del esquema de la finca son la misma. Si el
 * esquema ya la tiene con ese nombre, se enlaza; si no, se agrega (fuera del plan, para
 * que el equipo decida en qué semana de vida va).
 */
export async function enlazarVacunaConEsquema(supabase: SupabaseClient<Database>, fincaId: string, inventarioId: string, nombre: string): Promise<void> {
  const db = supabase as unknown as SupabaseClient
  const { data } = await db.from('vacunas_finca').select('id, nombre, inventario_id').eq('finca_id', fincaId)
  let filas = (data ?? []) as { id: string; nombre: string; inventario_id: string | null }[]
  // CB-121: si la finca todavía no había guardado su lista, primero se guarda la de arranque;
  // si no, quedaría solo esta vacuna y las demás desaparecerían
  if (!filas.length) {
    const { data: creadas } = await db.from('vacunas_finca')
      .insert(VACUNAS_INICIALES.map((n, i) => ({ finca_id: fincaId, nombre: n, orden: i, en_esquema: false })))
      .select('id, nombre, inventario_id')
    filas = (creadas ?? []) as typeof filas
  }
  const igual = filas.find(v => claveVacuna(v.nombre) === claveVacuna(nombre))
  if (igual) {
    if (igual.inventario_id !== inventarioId) await db.from('vacunas_finca').update({ inventario_id: inventarioId }).eq('id', igual.id)
  } else {
    await db.from('vacunas_finca').insert({ finca_id: fincaId, nombre, orden: filas.length + 1, en_esquema: false, inventario_id: inventarioId })
  }
}

// ───────── CB-118: el tipo de fármaco decide las unidades y las dosis ─────────
export const TIPOS_FARMACO = [
  { v: 'vacuna', t: 'Vacuna', unidades: ['frascos', 'dosis'], ejemplo: 'Newcastle + Bronquitis' },
  { v: 'antibiotico', t: 'Antibiótico', unidades: ['ml', 'litros', 'g', 'kg', 'frascos', 'sobres'], ejemplo: 'Enrofloxacina' },
  { v: 'antiparasitario', t: 'Antiparasitario', unidades: ['ml', 'litros', 'g', 'kg', 'frascos', 'sobres', 'unidades'], ejemplo: 'Levamisol' },
  { v: 'vitamina', t: 'Vitamina y suplemento', unidades: ['ml', 'litros', 'g', 'kg', 'sobres', 'tarros', 'bultos'], ejemplo: 'Complejo B' },
  { v: 'antiinflamatorio', t: 'Antiinflamatorio', unidades: ['ml', 'litros', 'g', 'frascos', 'sobres'], ejemplo: 'Meloxicam' },
  { v: 'otro', t: 'Otro', unidades: ['ml', 'litros', 'g', 'kg', 'unidades', 'frascos', 'tarros', 'galones', 'sobres', 'cajas', 'bultos', 'dosis'], ejemplo: 'Electrolitos' },
] as const

export const tipoFarmaco = (v: string | null | undefined) => TIPOS_FARMACO.find(t => t.v === v) ?? null
