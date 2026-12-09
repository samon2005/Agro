import { compararConGuia } from '@/lib/consumoGuia'
import { cn } from '@/lib/utils'

/** CB-73: cuánto falta o sobra frente a la guía de la línea, debajo del consumo */
export default function MensajeGuia({ gAve, guia }: { gAve: number | null; guia: number | null }) {
  const m = compararConGuia(gAve, guia)
  if (!m) return null
  return (
    <p className={cn('text-xs font-medium', m.tono === 'igual' ? 'text-green-800' : 'text-amber-800')}>{m.texto}</p>
  )
}
