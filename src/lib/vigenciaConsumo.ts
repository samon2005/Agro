/**
 * Hasta cuándo rige el consumo de un galpón (CB-64, José, 7 dic 2026).
 *
 * Un consumo se define en la fila de su día (produccion_diaria_aves) y lleva
 * `consumo_hasta`, el último día en que rige. El vigente de una fecha es el
 * último que se definió hasta ella; si se cambia a mitad de camino, manda la
 * fecha del nuevo. Los consumos de antes de esta regla no tienen fecha: no
 * bloquean, pero la campana pide ponérsela.
 *
 * La tarea "Cambiar el consumo" la arma la base (programar_cambio_consumo, migración 106).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/** Cuántos días antes de vencer avisa la campana (la tarea usa los mismos, en la base) */
export const DIAS_AVISO_CONSUMO = 2

export interface FilaConsumo { fecha: string; alimento_kg: number | string; consumo_hasta: string | null }

/** El último consumo con fecha "Rige hasta" que se definió hasta ese día */
export function consumoDefinido<F extends FilaConsumo>(filas: F[], fecha: string): F | null {
  return filas.reduce<F | null>((mejor, f) =>
    f.consumo_hasta && Number(f.alimento_kg) > 0 && f.fecha <= fecha && (!mejor || f.fecha > mejor.fecha) ? f : mejor, null)
}

/**
 * El día en que venció el consumo, si esa fecha se quedó sin uno vigente; null si
 * se puede registrar. Mira la fecha que se registra, no la de hoy. Un día que ya
 * tiene su propio consumo anotado (importado, por ejemplo) está cubierto.
 */
export function consumoVencidoEn(filas: FilaConsumo[], fecha: string): string | null {
  if (filas.some(f => f.fecha === fecha && Number(f.alimento_kg) > 0)) return null
  const d = consumoDefinido(filas, fecha)
  return d?.consumo_hasta && fecha > d.consumo_hasta ? d.consumo_hasta : null
}

/** Las filas que hacen falta para saber si un día de un lote tiene consumo vigente */
export async function leerVigencias(supabase: SupabaseClient<Database>, loteId: string, fecha: string): Promise<FilaConsumo[]> {
  const { data } = await supabase.from('produccion_diaria_aves').select('fecha, alimento_kg, consumo_hasta')
    .eq('lote_id', loteId).gt('alimento_kg', 0).lte('fecha', fecha)
    .or(`consumo_hasta.not.is.null,fecha.eq.${fecha}`)
    .order('fecha', { ascending: false }).limit(2)
  return data ?? []
}

/** "14 dic" */
export const diaMes = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace(' de ', ' ').replace('.', '')

/** Lo que se le dice a quien intenta registrar un día sin consumo vigente */
export function textoConsumoVencido(hasta: string, puedeCambiarlo: boolean): string {
  return puedeCambiarlo
    ? `El consumo venció el ${diaMes(hasta)}. Define el consumo nuevo, con su fecha "Rige hasta", para registrar los días que siguen.`
    : 'El consumo venció, avisa al Zootecnista o Administrador.'
}
