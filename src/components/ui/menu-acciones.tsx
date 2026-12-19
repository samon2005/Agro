'use client'

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

export interface Accion { texto: string; icono: NombreIcono; onClick: () => void }

/** Las acciones que no son la principal, guardadas en un solo botón para no llenar la pantalla */
export function MenuAcciones({ acciones, etiqueta = 'Opciones', enFranja, className }: {
  acciones: (Accion | false | null | undefined)[]
  etiqueta?: string
  /** Sobre la franja verde */
  enFranja?: boolean
  className?: string
}) {
  const lista = acciones.filter((a): a is Accion => Boolean(a))
  if (lista.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn('inline-flex shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors',
        enFranja ? 'h-11 bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20' : 'h-10 bg-white text-tinta ring-1 ring-black/10 hover:bg-gray-50', className)}>
        <Ic n="ajustes" className="size-4" /> {etiqueta}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
        {lista.map(a => (
          <DropdownMenuItem key={a.texto} onClick={a.onClick} className="cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm">
            <Ic n={a.icono} className="size-4 text-monte" /> {a.texto}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
