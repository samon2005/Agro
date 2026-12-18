import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { normalizaCategoria } from '@/lib/inventario'

/** CB-125: comparar cuánto cuesta cada ml, gramo o dosis entre proveedores, no el precio del envase */
export const UNIDADES_CONTENIDO = ['ml', 'litros', 'g', 'kg', 'dosis'] as const
export type UnidadBase = 'ml' | 'g' | 'dosis'

const A_BASE: Record<string, { base: UnidadBase; factor: number }> = {
  ml: { base: 'ml', factor: 1 }, litros: { base: 'ml', factor: 1000 },
  g: { base: 'g', factor: 1 }, kg: { base: 'g', factor: 1000 },
  dosis: { base: 'dosis', factor: 1 },
}

/** Lo que hace falta saber de un ítem para calcular su precio por ml, g o dosis */
export interface ItemConContenido {
  unidad_medida: string | null
  es_vacuna?: boolean | null
  dosis_por_unidad?: number | null
  contenido_envase?: number | null
  contenido_unidad?: string | null
}

/**
 * Cuánto trae cada unidad del ítem, en ml, g o dosis. Vacuna: las dosis de cada frasco
 * (o 1 si ya se cuenta en dosis). Si el ítem se cuenta en ml, litros, g o kg, la unidad
 * misma es el contenido. Si no hay forma de saberlo: null (falta el contenido).
 */
export function contenidoBase(i: ItemConContenido): { cantidad: number; base: UnidadBase } | null {
  if (i.es_vacuna && Number(i.dosis_por_unidad) > 0) return { cantidad: Number(i.dosis_por_unidad), base: 'dosis' }
  if (i.contenido_envase && i.contenido_unidad && A_BASE[i.contenido_unidad]) {
    const a = A_BASE[i.contenido_unidad]
    return { cantidad: Number(i.contenido_envase) * a.factor, base: a.base }
  }
  const u = i.unidad_medida ? A_BASE[i.unidad_medida] : null
  return u ? { cantidad: u.factor, base: u.base } : null
}

/** ¿El ítem se cuenta por envases (frascos, tarros…) y por eso hay que pedir cuánto trae cada uno? */
export const necesitaContenido = (unidad: string | null | undefined, esVacuna: boolean) =>
  !esVacuna && !!unidad && !A_BASE[unidad]

/** Precio de cada ml, g o dosis a partir del precio de cada unidad del ítem */
export function precioPorBase(i: ItemConContenido, precioUnitario: number | null): { valor: number; base: UnidadBase } | null {
  const c = contenidoBase(i)
  if (!c || precioUnitario == null || !(Number(precioUnitario) > 0)) return null
  return { valor: Number(precioUnitario) / c.cantidad, base: c.base }
}

export const plata = (n: number) => `$ ${n.toLocaleString('es-CO', { maximumFractionDigits: n < 10 ? 2 : 0 })}`
const num = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })

/** «tarro de 500 ml a $ 50.000» o «a $ 100 el ml» */
function describir(i: ItemConContenido, precioUnitario: number, base: UnidadBase) {
  if (i.es_vacuna && Number(i.dosis_por_unidad) > 0) return `frasco de ${num(Number(i.dosis_por_unidad))} dosis a ${plata(precioUnitario)}`
  if (i.contenido_envase && i.contenido_unidad) return `envase de ${num(Number(i.contenido_envase))} ${i.contenido_unidad} a ${plata(precioUnitario)}`
  return `a ${plata(precioUnitario)} el ${base === 'dosis' ? 'dosis' : i.unidad_medida ?? base}`
}

export interface PrecioProveedor {
  proveedor: string
  valor: number
  base: UnidadBase
  detalle: string
  fecha: string
}

const categoriasQueCompara = ['farmacos', 'medicamentos', 'desinfectantes']

/**
 * La última compra de cada proveedor del mismo producto (por nombre, sin mayúsculas ni tildes),
 * con su precio por ml, g o dosis. Solo se comparan precios de la misma unidad base.
 */
export async function preciosPorProveedor(supabase: SupabaseClient<Database>, fincaId: string, nombre: string, base?: UnidadBase): Promise<PrecioProveedor[]> {
  const clave = normalizaCategoria(nombre)
  const { data: items } = await supabase.from('inventario')
    .select('id, nombre, unidad_medida, es_vacuna, dosis_por_unidad, contenido_envase, contenido_unidad').eq('finca_id', fincaId)
  const mismos = (items ?? []).filter(i => normalizaCategoria(i.nombre) === clave)
  if (!mismos.length) return []
  const { data: compras } = await supabase.from('movimientos_inventario')
    .select('inventario_id, fecha, created_at, precio_unitario, proveedor')
    .in('inventario_id', mismos.map(i => i.id)).eq('tipo', 'entrada').not('proveedor', 'is', null).not('precio_unitario', 'is', null)
    .order('fecha', { ascending: false }).order('created_at', { ascending: false })
  const porProveedor = new Map<string, PrecioProveedor>()
  for (const c of compras ?? []) {
    const prov = (c.proveedor ?? '').trim()
    if (!prov || porProveedor.has(normalizaCategoria(prov))) continue
    const item = mismos.find(i => i.id === c.inventario_id)!
    const p = precioPorBase(item, Number(c.precio_unitario))
    if (!p || (base && p.base !== base)) continue
    porProveedor.set(normalizaCategoria(prov), { proveedor: prov, valor: p.valor, base: p.base, detalle: describir(item, Number(c.precio_unitario), p.base), fecha: c.fecha })
  }
  return [...porProveedor.values()].sort((a, b) => a.valor - b.valor)
}

const nombreBase = (b: UnidadBase) => (b === 'dosis' ? 'dosis' : b)

/** La frase del aviso, o null si hay un solo proveedor */
export function frasePrecios(precios: PrecioProveedor[]): string | null {
  if (precios.length < 2) return null
  const base = nombreBase(precios[0].base)
  const partes = precios.map(p => `Con ${p.proveedor} ${precios.indexOf(p) === 0 ? `el ${base} cuesta` : 'cuesta'} ${plata(p.valor)} (${p.detalle}).`)
  const barato = precios[0], caro = precios[precios.length - 1]
  if (caro.valor - barato.valor < 1e-9) return `${partes.join(' ')} Cuestan lo mismo por ${base}.`
  const pct = ((caro.valor - barato.valor) / caro.valor) * 100
  return `${partes.join(' ')} ${barato.proveedor} es ${pct.toLocaleString('es-CO', { maximumFractionDigits: 1 })} % más barato por ${base}.`
}

/**
 * El aviso al registrar una compra: compara con los otros proveedores del mismo producto.
 * Solo para quien ve dinero; es informativo, nunca bloquea. Devuelve null si no hay nada que comparar.
 */
export async function avisoDeComparacion(supabase: SupabaseClient<Database>, itemId: string, proveedor: string | null): Promise<string | null> {
  if (!proveedor?.trim()) return null
  const { data: item } = await supabase.from('inventario')
    .select('finca_id, nombre, unidad_medida, es_vacuna, dosis_por_unidad, contenido_envase, contenido_unidad, categoria_id')
    .eq('id', itemId).maybeSingle()
  if (!item) return null
  const { data: categoria } = item.categoria_id
    ? await supabase.from('inventario_categorias').select('nombre').eq('id', item.categoria_id).maybeSingle()
    : { data: null }
  const cat = categoria?.nombre
  if (!cat || !categoriasQueCompara.includes(normalizaCategoria(cat))) return null
  const propia = contenidoBase(item)
  if (!propia) return null
  return frasePrecios(await preciosPorProveedor(supabase, item.finca_id, item.nombre, propia.base))
}
