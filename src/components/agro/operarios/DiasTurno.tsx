import { cn } from '@/lib/utils'
import { DIAS_SEMANA } from '@/lib/desempeno'

/**
 * Los días de un turno en una sola letra (CB-99): L M X J V S D, con los del
 * turno resaltados. Los turnos viejos de una sola fecha no tienen días.
 */
export default function DiasTurno({ dias }: { dias: number[] }) {
  return (
    <span className="inline-flex gap-1" aria-label={DIAS_SEMANA.filter(d => dias.includes(d.n)).map(d => d.largo).join(', ')}>
      {DIAS_SEMANA.map(d => {
        const activo = dias.includes(d.n)
        return (
          <span key={d.n} title={d.largo} aria-hidden
            className={cn('inline-flex size-6 items-center justify-center rounded-md text-xs font-semibold',
              activo ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-300')}>
            {d.letra}
          </span>
        )
      })}
    </span>
  )
}
