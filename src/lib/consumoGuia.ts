import type { FilaReferencia } from '@/lib/referencias'
import { fijo } from '@/lib/numeros'

/** Lo que la guía de la línea dice que come un ave al día en esa semana de vida (g); null si no tiene el dato */
export function gramosGuiaEnSemana(referencia: Map<number, FilaReferencia>, semana: number | null): number | null {
  if (semana == null) return null
  const f = referencia.get(semana)
  if (f?.consumo_min_g != null && f?.consumo_max_g != null) return (Number(f.consumo_min_g) + Number(f.consumo_max_g)) / 2
  if (f?.consumo_min_g != null) return Number(f.consumo_min_g)
  if (f?.consumo_max_g != null) return Number(f.consumo_max_g)
  return null
}

/** Menos de esta diferencia (g por ave) se toma como igual a la guía (CB-73) */
export const TOLERANCIA_GUIA_G = 2

/**
 * CB-73: el mensaje corto que compara los g por ave con la guía. Solo informa:
 * no bloquea. null si falta el dato de la guía o el consumo.
 */
export function compararConGuia(gAve: number | null, guia: number | null, semana?: number | null): { texto: string; tono: 'igual' | 'falta' | 'sobra' } | null {
  if (gAve == null || !(gAve > 0) || guia == null) return null
  const dif = Math.round((gAve - guia) * 10) / 10
  // CB-101: dice qué semana de la guía usó
  const sem = semana != null ? `, semana ${semana}` : ''
  const ref = `frente a la guía (${fijo(guia, guia % 1 === 0 ? 0 : 1)} g${sem})`
  if (Math.abs(dif) < TOLERANCIA_GUIA_G) return { texto: `Igual a la guía (${fijo(guia, guia % 1 === 0 ? 0 : 1)} g por ave${sem})`, tono: 'igual' }
  return dif < 0
    ? { texto: `Faltan ${fijo(-dif, 1)} g por ave ${ref}`, tono: 'falta' }
    : { texto: `Sobran ${fijo(dif, 1)} g por ave ${ref}`, tono: 'sobra' }
}
