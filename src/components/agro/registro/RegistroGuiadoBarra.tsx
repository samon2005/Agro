'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { useRegistroGuiado } from './RegistroGuiadoProvider'

const ICONOS: NombreIcono[] = ['ubicacion', 'alimento', 'gallina', 'equipo']

/** Las secciones con franja verde: ahí la píldora va dentro de la franja */
const CON_FRANJA = ['/finanzas', '/alimento', '/aves-ponedoras', '/huevos']

/**
 * CB-71: el registro de la finca en pequeño, arriba de las demás pantallas,
 * mientras falte algún paso: los 4 pasos como puntos unidos y el que sigue.
 * En Resumen no sale: ahí está completo.
 */
export default function RegistroGuiadoBarra() {
  const ruta = usePathname()
  if (ruta === '/dashboard' || CON_FRANJA.includes(ruta)) return null
  return <PildoraRegistro className="mx-4 mt-3 justify-center md:mt-4" />
}

/** La píldora verde; `enFranja` la vuelve de vidrio para ir sobre el verde. */
export function PildoraRegistro({ enFranja = false, className }: { enFranja?: boolean; className?: string }) {
  const registro = useRegistroGuiado()
  if (!registro) return null
  const sig = registro.siguiente != null && registro.siguiente >= 0 ? registro.pasos[registro.siguiente] : null
  // El paso 1 se completa en Resumen → Datos de la finca
  const hrefDe = (i: number) => registro.pasos[i].href ?? '/dashboard'

  return (
    <nav aria-label="Registro de la finca" className={cn('flex', className)}>
      <div className={cn('entra-en-fila flex max-w-full items-center gap-3 rounded-full py-1.5 pr-1.5 pl-2 text-white md:gap-4',
        enFranja ? 'bg-white/10 ring-1 ring-white/15' : 'bg-monte shadow-lg shadow-monte/25')}>
        <ol className="flex shrink-0 items-center">
          {registro.pasos.map((p, i) => {
            const e = p.estado
            const clases = cn('flex size-7 items-center justify-center rounded-full transition-transform',
              e === 'hecho' && 'bg-white text-monte',
              e === 'siguiente' && 'bg-yema-400 text-tinta ring-4 ring-yema-400/30',
              e === 'disponible' && 'text-white ring-1 ring-white/40 ring-inset',
              e === 'bloqueado' && 'cursor-not-allowed border border-dashed border-white/30 text-white/40')
            const nombre = `Paso ${i + 1}: ${p.t}. ${p.d}`
            const icono = <Ic n={e === 'hecho' ? 'check' : e === 'bloqueado' ? 'bloqueado' : ICONOS[i] ?? 'circulo'} className="size-3.5" />
            return (
              <li key={p.t} className="flex items-center" aria-current={e === 'siguiente' ? 'step' : undefined}>
                {e === 'bloqueado' ? <span className={clases} title={nombre} aria-label={nombre}>{icono}</span>
                  : <Link href={hrefDe(i)} className={cn(clases, 'hover:scale-110')} title={nombre} aria-label={nombre}>{icono}</Link>}
                {i < registro.pasos.length - 1 && <span aria-hidden className={cn('h-0.5 w-2 md:w-5', e === 'hecho' ? 'bg-white' : 'bg-white/25')} />}
              </li>
            )
          })}
        </ol>
        <span className="min-w-0 truncate text-xs text-green-100">
          <span className="hidden md:inline">Registro {registro.hechos} de {registro.pasos.length} · </span>
          <span className="font-semibold text-white">{sig?.t}</span>
        </span>
        {sig && registro.siguiente != null && (
          <Link href={hrefDe(registro.siguiente)} aria-label={`Continuar: ${sig.t}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-yema-400 text-sm font-semibold text-tinta hover:bg-yema-300">→</Link>
        )}
      </div>
    </nav>
  )
}
