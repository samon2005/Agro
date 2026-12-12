import { compararConGuia } from '@/lib/consumoGuia'
import { cn } from '@/lib/utils'

/**
 * CB-73: cuánto falta o sobra frente a la guía de la línea, debajo del consumo.
 * CB-86: si el galpón tiene guía pero esa semana no trae consumo (Lohmann en
 * levante), lo dice en vez de no mostrar nada.
 */
export default function MensajeGuia({ gAve, guia, semanaSinDato }: { gAve: number | null; guia: number | null; semanaSinDato?: number | null }) {
  const m = compararConGuia(gAve, guia)
  if (!m) {
    if (guia == null && semanaSinDato != null && gAve != null && gAve > 0)
      return <p className="text-xs text-gray-500">La guía de la línea no trae consumo para la semana {semanaSinDato}: no hay con qué comparar.</p>
    return null
  }
  return (
    <p className={cn('text-xs font-medium', m.tono === 'igual' ? 'text-green-800' : 'text-amber-800')}>{m.texto}</p>
  )
}
