'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { useRegistroGuiado } from './RegistroGuiadoProvider'

const ICONOS: NombreIcono[] = ['ubicacion', 'alimento', 'gallina', 'equipo']

/**
 * CB-71: el registro de la finca en pequeño, arriba de las demás pantallas,
 * mientras falte algún paso: los 4 pasos como puntos unidos y el que sigue.
 * En Resumen no sale: ahí está completo.
 */
export default function RegistroGuiadoBarra() {
  const registro = useRegistroGuiado()
  const ruta = usePathname()
  if (!registro || ruta === '/dashboard') return null
  const sig = registro.siguiente != null && registro.siguiente >= 0 ? registro.pasos[registro.siguiente] : null
  // El paso 1 se completa en Resumen → Datos de la finca
  const hrefDe = (i: number) => registro.pasos[i].href ?? '/dashboard'

  return (
    <nav aria-label="Registro de la finca" className="mx-4 mt-3 flex justify-center md:mt-4">
      <div className="superficie entra-en-fila flex max-w-full items-center gap-3 rounded-full py-1.5 pr-1.5 pl-2 md:gap-4">
        <ol className="flex shrink-0 items-center">
          {registro.pasos.map((p, i) => {
            const e = p.estado
            const clases = cn('flex size-7 items-center justify-center rounded-full transition-transform',
              e === 'hecho' && 'bg-monte text-white',
              e === 'siguiente' && 'bg-yema-400 text-tinta ring-2 ring-yema-100',
              e === 'disponible' && 'border border-gray-300 bg-white text-gray-600',
              e === 'bloqueado' && 'cursor-not-allowed border border-dashed border-gray-300 bg-gray-50 text-gray-400')
            const nombre = `Paso ${i + 1}: ${p.t}. ${p.d}`
            const icono = <Ic n={e === 'hecho' ? 'check' : e === 'bloqueado' ? 'bloqueado' : ICONOS[i] ?? 'circulo'} className="size-3.5" />
            return (
              <li key={p.t} className="flex items-center" aria-current={e === 'siguiente' ? 'step' : undefined}>
                {e === 'bloqueado' ? <span className={clases} title={nombre} aria-label={nombre}>{icono}</span>
                  : <Link href={hrefDe(i)} className={cn(clases, 'hover:scale-110')} title={nombre} aria-label={nombre}>{icono}</Link>}
                {i < registro.pasos.length - 1 && <span aria-hidden className={cn('h-0.5 w-2 md:w-5', e === 'hecho' ? 'bg-monte' : 'bg-gray-200')} />}
              </li>
            )
          })}
        </ol>
        <span className="min-w-0 truncate text-xs text-gray-500">
          <span className="hidden md:inline">Registro {registro.hechos} de {registro.pasos.length} · </span>
          <span className="font-semibold text-tinta">{sig?.t}</span>
        </span>
        {sig && registro.siguiente != null && (
          <Link href={hrefDe(registro.siguiente)} aria-label={`Continuar: ${sig.t}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-monte text-sm text-white hover:bg-monte-oscuro">→</Link>
        )}
      </div>
    </nav>
  )
}
