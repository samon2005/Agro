'use client'

import type { ReactNode } from 'react'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { Info } from '@/components/ui/info'
import { cn } from '@/lib/utils'

/** Las piezas con que se arman las pestañas de Alimento: las mismas del Inicio. */
export function Panel({ icono, titulo, info, detalle, cifra, unidad, extra, className, children }: {
  icono: NombreIcono
  titulo: string
  /** La explicación, en la (i) junto al título */
  info?: ReactNode
  detalle?: ReactNode
  /** La cifra grande del recuadro y lo que significa */
  cifra?: string
  unidad?: string
  extra?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section aria-label={titulo} className={cn('superficie entra-en-fila rounded-3xl p-5 md:p-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-monte"><Ic n={icono} className="size-5" /></span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-tinta">{titulo}{info && <Info className="ml-2">{info}</Info>}</h2>
            {detalle && <p className="text-sm text-gray-500">{detalle}</p>}
          </div>
        </div>
        {cifra != null && (
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-3xl font-bold text-tinta tabular-nums">{cifra}</span>
            <span className="text-sm text-gray-500">{unidad}</span>
          </p>
        )}
        {extra}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** La fecha como una hoja de calendario: el día grande y el mes debajo */
export function HojaFecha({ fecha }: { fecha: string }) {
  const d = new Date(fecha + 'T00:00:00')
  return (
    <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-gray-50 py-1.5 leading-none">
      <span className="font-heading text-lg font-bold text-tinta tabular-nums">{d.getDate()}</span>
      <span className="mt-0.5 text-[0.6875rem] font-medium text-gray-500">{d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}</span>
    </span>
  )
}

export const mesDe = (fecha: string) => {
  const t = new Date(fecha + 'T00:00:00').toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Una lista partida por meses: el nombre del mes una sola vez, encima de sus renglones */
export function PorMes<T extends { fecha: string }>({ filas, clave, render }: { filas: T[]; clave: (f: T, i: number) => string; render: (f: T) => ReactNode }) {
  return (
    <ul className="max-h-[30rem] overflow-y-auto pr-1">
      {filas.map((f, i) => (
        <li key={clave(f, i)}>
          {(i === 0 || mesDe(filas[i - 1].fecha) !== mesDe(f.fecha)) && <p className="pb-1 pt-3 text-sm font-semibold text-monte first:pt-0">{mesDe(f.fecha)}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-100 py-2.5 sm:flex-nowrap">{render(f)}</div>
        </li>
      ))}
    </ul>
  )
}
