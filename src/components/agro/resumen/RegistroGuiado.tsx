'use client'

import Link from 'next/link'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { useRegistroGuiado, type EstadoPaso } from '@/components/agro/registro/RegistroGuiadoProvider'

const TEXTO_ESTADO: Record<EstadoPaso, string> = { hecho: 'Hecho', siguiente: 'Siguiente', bloqueado: 'Bloqueado', disponible: 'Disponible' }

const ICONOS: NombreIcono[] = ['ubicacion', 'alimento', 'gallina', 'equipo']

/** El registro de la finca completo, arriba de Resumen (CB-62). Los pasos salen de RegistroGuiadoProvider. */
export default function RegistroGuiado({ onEditarFinca }: { onEditarFinca: () => void }) {
  const registro = useRegistroGuiado()
  if (!registro) return null
  const pasos = registro.pasos
  const sig = registro.siguiente != null && registro.siguiente >= 0 ? pasos[registro.siguiente] : null
  const pct = (registro.hechos / pasos.length) * 100
  const boton = 'group inline-flex h-11 shrink-0 items-center gap-3 rounded-full bg-monte pr-2 pl-5 text-sm font-semibold text-white hover:bg-monte-oscuro'
  const flecha = <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-yema-400 text-tinta transition-transform group-hover:translate-x-0.5">→</span>

  return (
    <section aria-label="Registro de la finca" className="superficie rounded-3xl p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-tinta">Registra tu finca <span className="text-green-700">paso a paso</span></h2>
          <p className="mt-0.5 text-sm text-gray-500">Llevas {registro.hechos} de {pasos.length} pasos{sig ? `. Sigue: ${sig.t.toLowerCase()}.` : '.'}</p>
        </div>
        {sig && (sig.href
          ? <Link href={sig.href} className={boton}>Continuar {flecha}</Link>
          : <button type="button" onClick={onEditarFinca} className={boton}>Continuar {flecha}</button>)}
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={registro.hechos} aria-valuemin={0} aria-valuemax={pasos.length}>
        <div className="barra-se-llena h-full rounded-full bg-gradient-to-r from-monte to-green-500" style={{ width: `${pct}%` }} />
      </div>

      {/* En celular los pasos van en columna; en computador, en fila unidos por una línea */}
      <ol className="mt-6 grid gap-1 md:grid-cols-4 md:gap-4">
        {pasos.map((p, i) => {
          const e = p.estado
          const actual = e === 'siguiente'
          const dentro = (
            <>
              <span className="relative flex shrink-0 justify-center md:w-full">
                <span className={cn('relative z-10 flex size-12 items-center justify-center rounded-full transition-transform group-hover/paso:scale-105',
                  e === 'hecho' && 'bg-monte text-white',
                  actual && 'bg-yema-400 text-tinta ring-4 ring-yema-100',
                  e === 'disponible' && 'border-2 border-gray-300 bg-white text-gray-600',
                  e === 'bloqueado' && 'border-2 border-dashed border-gray-300 bg-gray-50 text-gray-400')}>
                  <Ic n={e === 'hecho' ? 'check' : e === 'bloqueado' ? 'bloqueado' : ICONOS[i] ?? 'circulo'} className="size-5" />
                </span>
                {/* La línea hacia el paso siguiente */}
                {i < pasos.length - 1 && (
                  <span aria-hidden className={cn('absolute top-1/2 left-[calc(50%+2rem)] hidden h-0.5 w-[calc(100%-3rem)] -translate-y-1/2 rounded-full md:block', e === 'hecho' ? 'bg-monte' : 'bg-gray-200')} />
                )}
              </span>
              <span className="min-w-0 md:mt-3 md:text-center">
                <span className={cn('block text-[0.6875rem] font-semibold', actual ? 'text-yema-500' : e === 'hecho' ? 'text-green-700' : 'text-gray-400')}>Paso {i + 1} · {TEXTO_ESTADO[e]}</span>
                <span className={cn('block text-sm font-bold', e === 'bloqueado' ? 'text-gray-400' : 'text-tinta')}>{p.t}</span>
                <span className="block text-xs leading-snug text-gray-500">{p.d}</span>
              </span>
            </>
          )
          const clases = cn('group/paso flex h-full w-full items-center gap-4 rounded-2xl p-2 text-left md:flex-col md:items-center md:gap-0 md:py-3',
            actual && 'bg-yema-50', e !== 'bloqueado' && !actual && 'hover:bg-gray-50', e === 'bloqueado' && 'cursor-not-allowed')
          return (
            <li key={p.t} aria-current={actual ? 'step' : undefined} style={{ animationDelay: `${i * 90}ms` }} className="entra-en-fila">
              {e === 'bloqueado' ? <div className={clases} aria-disabled>{dentro}</div>
                : p.href ? <Link href={p.href} className={clases}>{dentro}</Link>
                : <button type="button" onClick={onEditarFinca} className={clases}>{dentro}</button>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
