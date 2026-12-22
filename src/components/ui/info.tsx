'use client'

import type { ReactNode } from 'react'
import { Popover } from '@base-ui/react/popover'
import { cn } from '@/lib/utils'

/**
 * La ayuda de un título o de un campo: una (i) que abre su explicación al tocarla,
 * también en celular. Reemplaza los párrafos debajo de los títulos (Samuel, 22 dic 2026).
 */
export function Info({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={150} type="button" aria-label="Ver explicación" onClick={e => e.stopPropagation()}
        className={cn('relative inline-flex size-4 shrink-0 cursor-help items-center justify-center rounded-full bg-gray-100 align-middle text-[0.625rem] font-bold text-gray-500 before:absolute before:-inset-2 hover:bg-green-50 hover:text-monte', className)}>
        i
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} collisionPadding={12} className="z-[70]">
          <Popover.Popup className="max-w-72 rounded-xl bg-tinta px-3 py-2.5 text-xs leading-relaxed font-normal text-white shadow-xl outline-none">
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
