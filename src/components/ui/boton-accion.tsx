'use client'

import { Ic, type NombreIcono } from '@/components/ui/icon'

/** Una acción como tarjetita: el ícono en su cuadro y el nombre al lado, siempre a la vista */
export function BotonAccion({ icono, texto, onClick }: { icono: NombreIcono; texto: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="flex min-w-0 flex-col items-center gap-2 rounded-2xl bg-gray-50 px-3 py-3 text-center text-xs font-semibold text-tinta ring-1 ring-black/5 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:flex-row sm:text-left sm:text-sm">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-monte ring-1 ring-black/5"><Ic n={icono} className="size-4" /></span>
      <span className="min-w-0 leading-tight">{texto}</span>
    </button>
  )
}
