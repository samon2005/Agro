/**
 * Lo que se programa a futuro (CB-29 y CB-33): la próxima visita del
 * veterinario y los pesajes de un lote. Sale en el Calendario (CB-32) y en la
 * campana unos días antes.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { dbGenerico } from '@/lib/especiesConfig'
import { aFechaLocal } from '@/lib/fechas'
import { sumarDias } from '@/lib/cierreSemanal'

export type TipoProgramada = 'visita_veterinario' | 'pesaje'

export interface ActividadProgramada {
  id: string
  finca_id: string
  lote_id: string | null
  tipo: TipoProgramada
  fecha: string
  veterinario_id: string | null
  nota: string | null
  hecha: boolean
  /** CB-115: quien hace el pesaje; le sale en Mis tareas */
  responsable_id?: string | null
}

export type UnidadFrecuencia = 'dias' | 'semanas' | 'meses'
export const UNIDADES_FRECUENCIA: { v: UnidadFrecuencia; t: string; uno: string }[] = [
  { v: 'dias', t: 'días', uno: 'día' },
  { v: 'semanas', t: 'semanas', uno: 'semana' },
  { v: 'meses', t: 'meses', uno: 'mes' },
]

/** Cuántos días antes de la fecha avisa la campana (por definir con José) */
export const DIAS_AVISO_PROGRAMADA = 2

/** "cada 15 días", "cada semana", "cada 2 meses" */
export function textoFrecuencia(cantidad: number | null | undefined, unidad: string | null | undefined): string | null {
  const u = UNIDADES_FRECUENCIA.find(x => x.v === unidad)
  if (!cantidad || !u) return null
  return cantidad === 1 ? `cada ${u.uno}` : `cada ${cantidad} ${u.t}`
}

/** La fecha más la frecuencia: 1 dic + 15 días = 16 dic; 31 ene + 1 mes = 28 feb */
export function sumarFrecuencia(fecha: string, cantidad: number, unidad: UnidadFrecuencia): string {
  if (unidad === 'dias') return sumarDias(fecha, cantidad)
  if (unidad === 'semanas') return sumarDias(fecha, cantidad * 7)
  const d = new Date(fecha + 'T00:00:00')
  const dia = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + cantidad)
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(dia, ultimo))
  return aFechaLocal(d)
}

export async function cargarProgramadas(supabase: SupabaseClient<Database>, fincaId: string): Promise<ActividadProgramada[]> {
  const { data } = await dbGenerico(supabase).from('actividades_programadas')
    .select('id, finca_id, lote_id, tipo, fecha, veterinario_id, nota, hecha, responsable_id')
    .eq('finca_id', fincaId).order('fecha')
  return (data ?? []) as ActividadProgramada[]
}

export async function programar(
  supabase: SupabaseClient<Database>,
  fila: { finca_id: string; tipo: TipoProgramada; fecha: string; lote_id?: string | null; veterinario_id?: string | null; nota?: string | null; responsable_id?: string | null },
) {
  return dbGenerico(supabase).from('actividades_programadas').insert(fila)
}
