import { compararConGuia } from '@/lib/consumoGuia'
import { cn } from '@/lib/utils'

/**
 * CB-73: cuánto falta o sobra frente a la guía de la línea, debajo del consumo.
 * CB-86: si el galpón tiene guía pero esa semana no trae consumo (Lohmann en
 * levante), lo dice en vez de no mostrar nada.
 * CB-101: `semana` es la semana de la guía que se usó; sale en el mensaje.
 */
export default function MensajeGuia({ gAve, guia, semana, sinGuia }: { gAve: number | null; guia: number | null; semana?: number | null; sinGuia?: boolean }) {
  // CB-131: una línea sin guía lo dice claro, no deja el espacio vacío
  if (sinGuia) return <p className="text-xs text-gray-500">Esta línea no tiene guía de consumo: no hay con qué comparar.</p>
  const m = compararConGuia(gAve, guia, semana)
  if (!m) {
    if (guia == null && semana != null && gAve != null && gAve > 0)
      return <p className="text-xs text-gray-500">La guía de la línea no trae consumo para la semana {semana}: no hay con qué comparar.</p>
    return null
  }
  return (
    <p className={cn('text-xs font-medium', m.tono === 'igual' ? 'text-green-800' : 'text-amber-800')}>{m.texto}</p>
  )
}
