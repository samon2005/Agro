'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { useRegistroGuiado, type EstadoPaso } from '@/components/agro/registro/RegistroGuiadoProvider'

const TEXTO_ESTADO: Record<EstadoPaso, string> = { hecho: 'Hecho', siguiente: 'Siguiente', bloqueado: 'Bloqueado', disponible: 'Disponible' }

/** El registro de la finca completo, arriba de Resumen (CB-62). Los pasos salen de RegistroGuiadoProvider. */
export default function RegistroGuiado({ onEditarFinca }: { onEditarFinca: () => void }) {
  const registro = useRegistroGuiado()
  // En una sola línea; los cuatro pasos se abren al pedirlos
  const [abierto, setAbierto] = useState(false)
  if (!registro) return null
  const sig = registro.siguiente != null && registro.siguiente >= 0 ? registro.pasos[registro.siguiente] : null
  const pasos = registro.pasos
  const estado = (i: number) => pasos[i].estado

  return (
    <section aria-label="Registro de la finca" className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-gray-600">
        <span className="flex gap-1" aria-hidden>
          {pasos.map((p, i) => <span key={i} className={cn('h-1.5 w-7 rounded-full', p.estado === 'hecho' ? 'bg-monte' : 'bg-gray-300')} />)}
        </span>
        <span>Registro de la finca · {registro.hechos} de 4 pasos</span>
        {sig && (sig.href
          ? <Link href={sig.href} className="font-semibold text-monte underline underline-offset-4">{sig.t}</Link>
          : <button type="button" onClick={onEditarFinca} className="font-semibold text-monte underline underline-offset-4">{sig.t}</button>)}
        <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className="text-gray-500 hover:text-gray-800">
          {abierto ? 'Ocultar' : 'Ver los pasos'}
        </button>
      </div>
      {abierto && (
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {pasos.map((p, i) => {
          const e = estado(i)
          const clases = cn('flex h-full w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
            e === 'hecho' && 'border-green-200 bg-green-50/60 hover:bg-green-50',
            e === 'siguiente' && 'border-green-700 bg-white shadow-sm hover:bg-green-50/40',
            e === 'disponible' && 'border-gray-300 bg-white hover:border-green-600',
            e === 'bloqueado' && 'cursor-not-allowed border-dashed border-gray-200 bg-gray-50')
          const dentro = (
            <>
              <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                e === 'hecho' || e === 'siguiente' ? 'bg-green-700 text-white' : e === 'disponible' ? 'bg-gray-100 text-gray-700' : 'bg-gray-200 text-gray-500')}>
                {e === 'hecho' ? '✓' : e === 'bloqueado' ? <Ic n="bloqueado" className="size-3.5" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn('block text-sm font-semibold', e === 'bloqueado' ? 'text-gray-500' : 'text-gray-900')}>{i + 1}. {p.t}</span>
                <span className="block text-xs text-gray-500">{p.d}</span>
                <span className={cn('mt-1 inline-block text-[0.6875rem] font-medium', e === 'hecho' || e === 'siguiente' ? 'text-green-800' : 'text-gray-500')}>{TEXTO_ESTADO[e]}</span>
              </span>
            </>
          )
          return (
            <li key={p.t} aria-current={e === 'siguiente' ? 'step' : undefined}>
              {e === 'bloqueado' ? <div className={clases} aria-disabled>{dentro}</div>
                : p.href ? <Link href={p.href} className={clases}>{dentro}</Link>
                : <button type="button" onClick={onEditarFinca} className={clases}>{dentro}</button>}
            </li>
          )
        })}
      </ol>
      )}
    </section>
  )
}
