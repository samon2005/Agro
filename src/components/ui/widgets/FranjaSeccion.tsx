import type { ReactNode } from 'react'

/** El botón principal de la sección, sobre la franja: uno solo por página */
export const BOTON_FRANJA = 'inline-flex h-11 items-center gap-2 rounded-full bg-yema-400 px-5 text-sm font-semibold text-tinta shadow-lg shadow-black/20 transition-colors hover:bg-yema-300 disabled:opacity-50'
/** Los demás botones de la franja, de vidrio */
export const BOTON_FRANJA_2 = 'inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20 disabled:opacity-50'

/**
 * La cabeza de una sección, con la estética del Resumen: la franja verde de lado
 * a lado con el símbolo de la marca. Va de primera en una página con
 * p-4 md:p-8; lo que siga con -mt-* queda montado sobre la franja.
 */
export default function FranjaSeccion({ titulo, detalle, acciones, corta }: {
  titulo: string
  detalle?: ReactNode
  acciones?: ReactNode
  /** Cuando nada va montado encima, la franja termina antes */
  corta?: boolean
}) {
  return (
    <div className={`relative isolate -mx-4 -mt-4 px-4 pt-7 ${corta ? 'pb-8' : 'pb-20'} text-white [border-image:linear-gradient(180deg,#0f4630,#185a3e)_fill_0//0_100vmax] [clip-path:inset(0_-100vmax)] md:-mx-8 md:-mt-8 md:px-8 md:pt-9`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 max-md:overflow-x-clip">
        <div className="absolute -top-24 right-0 size-72 rounded-full bg-yema-400/15 blur-3xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/engranja-simbolo-sobre-monte.svg" alt="" className="absolute right-0 -bottom-20 size-64 opacity-[0.13] motion-safe:animate-[spin_24s_linear_infinite] md:right-40 md:size-72" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-white md:text-[2.5rem] md:leading-tight">{titulo}</h1>
          {detalle && <p className="mt-1 text-base text-green-100/90">{detalle}</p>}
        </div>
        {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
      </div>
    </div>
  )
}
