/**
 * Traslados de cerdas entre naves (José, 23 nov 2026): cada nave tiene su etapa.
 * La gestante pasa a parideras unos días antes del parto (Parámetros →
 * "Pasa a parideras antes del parto") y, al destetar, vuelve a gestación.
 * Única fuente: el botón Trasladar, el aviso de parideras y el destete mueven a
 * la cerda con esta función, que deja el paso en `traslados_cerdas`.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { nombrePuestos, type NaveRef } from '@/lib/instalaciones'

export type MotivoTraslado = 'parto' | 'destete' | 'otro'

/** Las naves a donde suele ir la cerda según lo que le toca */
export function navesDestino(naves: NaveRef[], motivo: MotivoTraslado, desdeId: string | null): NaveRef[] {
  const otras = naves.filter(n => n.id !== desdeId)
  const uso = motivo === 'parto' ? 'parideras' : motivo === 'destete' ? 'gestacion' : null
  const deLaEtapa = uso ? otras.filter(n => n.uso === uso) : []
  return deLaEtapa.length > 0 ? [...deLaEtapa, ...otras.filter(n => !deLaEtapa.includes(n))] : otras
}

/** El primer puesto libre de una nave (jaulas o parideras numeradas), o null */
export async function primerPuestoLibre(supabase: SupabaseClient<Database>, nave: NaveRef): Promise<number | null> {
  if (!nave.puestos || !nombrePuestos(nave.uso)) return null
  const { data } = await supabase.from('reproductoras_cerdos').select('puesto')
    .eq('ubicacion_id', nave.id).neq('estado', 'descartada').not('puesto', 'is', null)
  const ocupados = new Set((data ?? []).map(r => r.puesto))
  for (let i = 1; i <= nave.puestos; i++) if (!ocupados.has(i)) return i
  return null
}

export async function trasladarCerda(supabase: SupabaseClient<Database>, p: {
  cerda: { id: string; finca_id: string; ubicacion_id: string | null; puesto: number | null; codigo: string }
  hacia: NaveRef
  puesto: number | null
  motivo: MotivoTraslado
  fecha?: string
  observaciones?: string | null
}): Promise<{ error: string | null }> {
  const { cerda, hacia, puesto } = p
  if (puesto != null) {
    if (!hacia.puestos || puesto < 1 || puesto > hacia.puestos) return { error: `${hacia.nombre} va del puesto 1 al ${hacia.puestos ?? 0}` }
    const { data: ocupada } = await supabase.from('reproductoras_cerdos').select('codigo')
      .eq('ubicacion_id', hacia.id).eq('puesto', puesto).neq('estado', 'descartada').neq('id', cerda.id).limit(1)
    if (ocupada && ocupada.length > 0) return { error: `El puesto ${puesto} de ${hacia.nombre} lo tiene la cerda ${ocupada[0].codigo}` }
  }
  const { error } = await supabase.from('reproductoras_cerdos').update({ ubicacion_id: hacia.id, puesto }).eq('id', cerda.id)
  if (error) return { error: 'No se pudo trasladar la cerda' }
  await supabase.from('traslados_cerdas').insert({
    finca_id: cerda.finca_id, reproductora_id: cerda.id,
    desde_id: cerda.ubicacion_id, hacia_id: hacia.id, desde_puesto: cerda.puesto, hacia_puesto: puesto,
    fecha: p.fecha ?? hoyLocal(), motivo: p.motivo, observaciones: p.observaciones ?? null,
  })
  return { error: null }
}
