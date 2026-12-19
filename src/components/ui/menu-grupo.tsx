'use client'

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { ChevronDownIcon } from 'lucide-react'

export interface Accion { texto: string; icono: NombreIcono; onClick: () => void; elegida?: boolean }

const ESTILOS = {
  /** Sobre la franja verde */
  franja: 'h-11 rounded-full bg-white/10 px-4 text-sm text-white ring-1 ring-white/25 hover:bg-white/20',
  /** Dentro de una tarjeta */
  tarjeta: 'h-11 rounded-full bg-gray-50 px-4 text-sm text-tinta ring-1 ring-black/10 hover:bg-white hover:shadow-md',
  /** Las secciones del galpón */
  seccion: 'min-h-14 flex-col justify-center rounded-2xl px-2 py-2 text-xs text-gray-600 hover:bg-gray-100 hover:text-tinta sm:flex-row sm:text-sm',
}

/** Los botones de una misma categoría, en un desplegable con su nombre. Si solo queda uno, sale como botón normal */
export function MenuGrupo({ texto, icono, acciones, estilo = 'tarjeta', activa, className }: {
  texto: string
  icono: NombreIcono
  acciones: (Accion | false | null | undefined)[]
  estilo?: keyof typeof ESTILOS
  /** La categoría donde se está parado: va en verde */
  activa?: boolean
  className?: string
}) {
  const lista = acciones.filter((a): a is Accion => Boolean(a))
  if (lista.length === 0) return null
  const clase = cn('inline-flex min-w-0 items-center gap-2 font-semibold transition-all', ESTILOS[estilo], activa && 'bg-monte text-white hover:bg-monte hover:text-white', className)
  const claseIcono = cn('size-4 shrink-0', activa || estilo === 'franja' ? 'text-yema-400' : 'text-monte')
  if (lista.length === 1) {
    return (
      <button type="button" onClick={lista[0].onClick} aria-pressed={activa} className={clase}>
        <Ic n={lista[0].icono} className={claseIcono} /> {lista[0].texto}
      </button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={clase}>
        <Ic n={icono} className={claseIcono} />
        <span className="inline-flex items-center gap-1 text-center leading-tight">{texto}<ChevronDownIcon className="size-3.5 shrink-0 opacity-60" /></span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-2xl p-1.5">
        {lista.map(a => (
          <DropdownMenuItem key={a.texto} onClick={a.onClick} className={cn('cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm', a.elegida && 'bg-green-50 font-semibold')}>
            <Ic n={a.icono} className="size-4 text-monte" /> {a.texto}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
