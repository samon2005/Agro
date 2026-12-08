import type { SupabaseClient } from '@supabase/supabase-js'
import { dbGenerico } from '@/lib/especiesConfig'
import { aFechaLocal } from '@/lib/fechas'

/**
 * Labores con los animales: hora de inicio, hora de fin y duración (CB-30,
 * migración 109). Única fuente de los nombres, los botones y los promedios.
 * La hora la pone la base; aquí solo se llama a sus funciones.
 */
export type TipoLabor = 'recoleccion' | 'vacunacion' | 'pesaje' | 'desinfeccion' | 'tratamiento' | 'otra'

/** `t` es el nombre en las listas; `b` va en los botones: "Iniciar recolección" */
export const LABORES: Record<TipoLabor, { t: string; b: string }> = {
  recoleccion: { t: 'Recolección', b: 'recolección' },
  vacunacion: { t: 'Vacunación', b: 'vacunación' },
  pesaje: { t: 'Pesaje', b: 'pesaje' },
  desinfeccion: { t: 'Desinfección', b: 'desinfección' },
  tratamiento: { t: 'Tratamiento', b: 'tratamiento' },
  otra: { t: 'Otra labor con los animales', b: 'labor' },
}

export interface Labor {
  id: string; finca_id: string; tarea_id: string | null; labor: TipoLabor
  operario_id: string | null; persona: string | null; lugar: string | null
  instalacion_id: string | null; lote_id: string | null
  fecha: string; inicio: string; fin: string | null; duracion_min: number | null
  fin_a_mano: boolean; corregida_por: string | null
}

/** Desde esta hora, una labor de hoy sin finalizar ya se avisa (el fin del día de trabajo) */
export const HORA_FIN_DIA = 18

/** La labor que sugiere lo que se escribió en la tarea; null si no toca a los animales */
export function sugerirLabor(descripcion: string): TipoLabor | null {
  const d = descripcion.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (/\bdesinfec/.test(d)) return 'desinfeccion'
  if (/\bvacun/.test(d)) return 'vacunacion'
  if (/\b(pesaje|pesar)\b/.test(d)) return 'pesaje'
  if (/\b(recoleccion|recolectar|recoger)\b/.test(d) && !/mortalidad|muert|basura/.test(d)) return 'recoleccion'
  if (/\b(tratamiento|medicar|medicacion)\b/.test(d)) return 'tratamiento'
  return null
}

/** Quedó en curso: de otro día, o de hoy cuando ya terminó el día de trabajo */
export function quedoEnCurso(l: Pick<Labor, 'fecha' | 'fin'>, ahora = new Date()): boolean {
  if (l.fin) return false
  const hoy = aFechaLocal(ahora)
  return l.fecha < hoy || (l.fecha === hoy && ahora.getHours() >= HORA_FIN_DIA)
}

export function textoDuracion(min: number): string {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`
}

export const horaDe = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })

/** "07:02", para los campos de hora */
export function horaCampo(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Las horas escritas, como momentos. Si termina antes de empezar, pasó la medianoche. */
export function momentos(fecha: string, inicio: string, fin: string): { inicio: Date; fin: Date } {
  const i = new Date(`${fecha}T${inicio}:00`)
  const f = new Date(`${fecha}T${fin}:00`)
  if (f < i) f.setDate(f.getDate() + 1)
  return { inicio: i, fin: f }
}

export interface PromedioLabor { labor: TipoLabor; veces: number; promedio: number; corta: number; larga: number }

/** Cuánto demora cada labor, con las que ya terminaron */
export function promediosLabores(labores: Labor[]): PromedioLabor[] {
  return (Object.keys(LABORES) as TipoLabor[]).flatMap(labor => {
    const d = labores.filter(l => l.labor === labor && l.duracion_min != null).map(l => l.duracion_min as number)
    if (d.length === 0) return []
    return [{ labor, veces: d.length, promedio: d.reduce((s, x) => s + x, 0) / d.length, corta: Math.min(...d), larga: Math.max(...d) }]
  })
}

// Lo que cambió en una pantalla se ve en las otras (la campana, la lista, Desempeño)
const EVENTO = 'engranja:labores'
export const avisarLabores = () => window.dispatchEvent(new Event(EVENTO))
export function alCambiarLabores(f: () => void) {
  window.addEventListener(EVENTO, f)
  return () => window.removeEventListener(EVENTO, f)
}

type Resultado = { labor: Labor | null; error: string | null }

async function llamar(supabase: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<Resultado> {
  const { data, error } = await dbGenerico(supabase).rpc(fn, args)
  if (error) {
    // Los errores de las funciones vienen en palabras del productor
    const propio = error.code === 'P0001' || error.code === '42501'
    return { labor: null, error: propio ? error.message : 'No se pudo guardar la labor. Revisa la conexión e intenta otra vez.' }
  }
  avisarLabores()
  return { labor: (data as Labor | null) ?? null, error: null }
}

export const iniciarLabor = (s: SupabaseClient, fincaId: string, desde: { tareaId: string } | { labor: TipoLabor; loteId: string }) =>
  llamar(s, 'iniciar_labor', 'tareaId' in desde
    ? { p_finca: fincaId, p_tarea: desde.tareaId }
    : { p_finca: fincaId, p_labor: desde.labor, p_lote: desde.loteId })
export const finalizarLabor = (s: SupabaseClient, id: string, fin?: Date) =>
  llamar(s, 'finalizar_labor', { p_id: id, p_fin: fin?.toISOString() ?? null })
export const corregirLabor = (s: SupabaseClient, id: string, inicio: Date, fin: Date) =>
  llamar(s, 'corregir_labor', { p_id: id, p_inicio: inicio.toISOString(), p_fin: fin.toISOString() })
export const anularLabor = (s: SupabaseClient, id: string) => llamar(s, 'anular_labor', { p_id: id })
