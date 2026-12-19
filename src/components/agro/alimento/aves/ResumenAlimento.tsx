'use client'

import type { ReactNode } from 'react'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

export interface FilaResumen { clave: string; nombre: ReactNode; valor: ReactNode; nota?: ReactNode; mal?: boolean }

export interface BloqueResumen {
  titulo: string
  icono: NombreIcono
  /** La cifra grande y lo que significa */
  cifra: string
  unidad: string
  filas: FilaResumen[]
  vacio: string
  detalle: string
  onDetalle: () => void
  accion?: { texto: string; onClick: () => void; disabled?: boolean }
}

/** El inicio de Alimento: un recuadro por parte, con lo esencial, su botón y el paso al detalle. */
export default function ResumenAlimento({ bloques }: { bloques: BloqueResumen[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {bloques.map((b, i) => (
        <section key={b.titulo} aria-label={b.titulo} style={{ animationDelay: `${i * 70}ms` }} className="superficie entra-en-fila flex flex-col rounded-3xl p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-monte"><Ic n={b.icono} className="size-5" /></span>
              <h2 className="text-lg font-bold text-tinta">{b.titulo}</h2>
            </div>
            {b.accion && (
              <button type="button" onClick={b.accion.onClick} disabled={b.accion.disabled}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-monte px-4 text-sm font-semibold text-white hover:bg-monte-oscuro disabled:opacity-40">
                <Ic n="mas" className="size-3.5" /> {b.accion.texto}
              </button>
            )}
          </div>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="font-heading text-3xl font-bold text-tinta tabular-nums">{b.cifra}</span>
            <span className="text-sm text-gray-500">{b.unidad}</span>
          </p>
          {b.filas.length === 0 ? <p className="mt-3 text-sm text-gray-500">{b.vacio}</p> : (
            <ul className="mt-3 divide-y divide-gray-100">
              {b.filas.slice(0, 4).map(f => (
                <li key={f.clave} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-gray-800">{f.nombre}</span>
                    {f.nota && <span className="block truncate text-xs text-gray-500">{f.nota}</span>}
                  </span>
                  <span className={cn('shrink-0 text-sm font-semibold tabular-nums', f.mal ? 'text-red-600' : 'text-tinta')}>{f.valor}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={b.onDetalle} className="mt-auto self-start pt-3 text-sm font-semibold text-monte hover:underline">
            {b.detalle}{b.filas.length > 4 ? ` (${b.filas.length})` : ''} →
          </button>
        </section>
      ))}
    </div>
  )
}
