'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useRegistroGuiado } from './RegistroGuiadoProvider'

/**
 * CB-71: el registro de la finca en pequeño, arriba de las demás pantallas,
 * mientras falte algún paso. Lleva al paso que sigue y se abre para ver los 4.
 * En Resumen no sale: ahí está completo.
 */
export default function RegistroGuiadoBarra() {
  const registro = useRegistroGuiado()
  const ruta = usePathname()
  const [abierta, setAbierta] = useState(false)
  if (!registro || ruta === '/dashboard') return null
  const sig = registro.siguiente != null && registro.siguiente >= 0 ? registro.pasos[registro.siguiente] : null
  // El paso 1 se completa en Resumen → Datos de la finca
  const hrefDe = (i: number) => registro.pasos[i].href ?? '/dashboard'

  return (
    <div aria-label="Registro de la finca" className="mx-4 mt-3 md:mx-8 md:mt-5">
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50/70 px-3 py-1.5 text-xs text-green-900 md:text-sm">
        <span className="flex shrink-0 gap-0.5" aria-hidden>
          {registro.pasos.map((p, i) => <span key={i} className={cn('h-1.5 w-3 rounded-full md:w-4', p.estado === 'hecho' ? 'bg-green-700' : 'bg-green-200')} />)}
        </span>
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">Registro de la finca · {registro.hechos} de 4<span className="hidden sm:inline"> pasos</span></span>
          {sig && registro.siguiente != null && (
            <> · <Link href={hrefDe(registro.siguiente)} className="font-medium underline underline-offset-2 hover:text-green-700">
              <span className="hidden sm:inline">Siguiente: </span>{sig.t}
            </Link></>
          )}
        </span>
        <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta}
          className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-green-800 hover:bg-green-100">
          <span className="hidden sm:inline">{abierta ? 'Ocultar' : 'Ver los pasos'}</span>
          {abierta ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </button>
      </div>
      {abierta && (
        <ol className="mt-1.5 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
          {registro.pasos.map((p, i) => {
            const dentro = (
              <>
                <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-bold',
                  p.estado === 'hecho' || p.estado === 'siguiente' ? 'bg-green-700 text-white' : 'bg-gray-200 text-gray-600')}>
                  {p.estado === 'hecho' ? '✓' : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.t}</span>
                  <span className="block truncate text-gray-500">{p.d}</span>
                </span>
              </>
            )
            const clases = cn('flex items-start gap-2 rounded-lg border bg-white px-2.5 py-1.5 text-xs',
              p.estado === 'siguiente' ? 'border-green-700' : 'border-gray-200', p.estado === 'bloqueado' && 'opacity-60')
            return (
              <li key={p.t}>
                {p.estado === 'bloqueado' ? <div className={clases} aria-disabled>{dentro}</div>
                  : <Link href={hrefDe(i)} className={cn(clases, 'hover:border-green-600')}>{dentro}</Link>}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
