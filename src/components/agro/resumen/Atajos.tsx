'use client'

import Link from 'next/link'
import { Ic } from '@/components/ui/icon'
import { usePermisos } from '@/components/agro/RolProvider'
import { atajosDe } from '@/lib/atajos'

/** «¿Qué necesitas hoy?»: se entra por lo que la persona quiere hacer, no por el nombre de la sección */
export default function Atajos({ especies }: { especies: string[] }) {
  const p = usePermisos()
  const atajos = atajosDe({ ve: p.ve, especies, soloVer: p.soloVer }).slice(0, 8)
  if (atajos.length < 2) return null
  return (
    <section aria-label="Accesos directos">
      <h2 className="mb-3 text-xl font-bold text-tinta">¿Qué necesitas <span className="text-green-700">hoy</span>?</h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {atajos.map((a, i) => (
          <li key={a.href} className="animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none" style={{ animationDelay: `${i * 50}ms` }}>
            <Link href={a.href} className="group superficie flex h-full flex-col justify-between gap-5 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:!bg-monte md:p-5">
              <span className="flex items-start justify-between gap-2">
                <span className="text-xs leading-snug text-gray-500 group-hover:text-green-200">{a.quiero}</span>
                <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600 group-hover:bg-yema-400 group-hover:text-tinta">→</span>
              </span>
              <span className="flex items-center gap-2 font-heading text-base font-bold text-tinta group-hover:text-white md:text-lg">
                <Ic n={a.icono} className="size-5 text-monte group-hover:text-yema-400" /> {a.titulo}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
