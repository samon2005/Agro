'use client'

import Link from 'next/link'
import { Ic } from '@/components/ui/icon'
import { usePermisos } from '@/components/agro/RolProvider'
import { accionesDirectas } from '@/lib/atajos'

/** Las acciones de todos los días: cada una abre su formulario, sin pasar por la sección */
export default function Atajos({ especies, loteId }: { especies: string[]; loteId?: string | null }) {
  const p = usePermisos()
  const acciones = accionesDirectas({ ve: p.ve, especies, soloVer: p.soloVer, registraDinero: p.verDinero, loteId })
  if (acciones.length === 0) return null
  return (
    <ul aria-label="Acciones directas" className="grid grid-cols-2 gap-3 md:flex md:flex-wrap md:gap-4">
      {acciones.map((a, i) => (
        <li key={a.href} className="entra-en-fila md:flex-1" style={{ animationDelay: `${i * 50}ms` }}>
          <Link href={a.href} className="superficie flex h-full items-center gap-3 rounded-2xl p-4 text-sm font-semibold text-tinta transition-transform hover:-translate-y-0.5">
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-yema-400 text-tinta"><Ic n={a.icono} className="size-[18px]" /></span>
            {a.texto}
          </Link>
        </li>
      ))}
    </ul>
  )
}
