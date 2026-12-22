'use client'

import { useEffect, useState } from 'react'
import { useFinca } from '@/components/agro/FincaProvider'
import { Skeleton } from '@/components/ui/skeleton'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import FranjaSeccion, { BOTON_FRANJA } from '@/components/ui/widgets/FranjaSeccion'
import VacunacionesFinca from '@/components/agro/aves/bioseguridad/VacunacionesFinca'
import DesinfeccionesFinca from '@/components/agro/aves/bioseguridad/DesinfeccionesFinca'
import VeterinariosFinca from '@/components/agro/aves/sanitario/VeterinariosFinca'

type Pestana = 'vacunaciones' | 'veterinarios' | 'desinfecciones'

const PESTANAS: { id: Pestana; texto: string; icono: NombreIcono; boton: string | null }[] = [
  { id: 'vacunaciones', texto: 'Vacunaciones', icono: 'vacuna', boton: 'Registrar Vacunación' },
  { id: 'veterinarios', texto: 'Veterinarios', icono: 'hospital', boton: null },
  { id: 'desinfecciones', texto: 'Desinfecciones', icono: 'desinfeccion', boton: 'Registrar Desinfección' },
]

/** CB-161: las vacunaciones, los veterinarios y las desinfecciones de toda la finca, en un solo lugar */
export default function BioseguridadPage() {
  const { fincaActual, loading } = useFinca()
  const [pestana, setPestana] = useState<Pestana>('vacunaciones')
  const [registrando, setRegistrando] = useState(false)

  useEffect(() => {
    const pedida = PESTANAS.find(p => p.id === new URLSearchParams(window.location.search).get('tab'))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pedida) setPestana(pedida.id)
  }, [])

  if (loading || !fincaActual) return <div className="p-4 md:p-8"><Skeleton className="h-64 rounded-xl" /></div>
  const actual = PESTANAS.find(p => p.id === pestana)!

  function elegir(id: Pestana) {
    setPestana(id)
    setRegistrando(false)
    window.history.replaceState(null, '', `/bioseguridad?tab=${id}`)
  }

  return (
    <div className="space-y-5 p-4 md:p-8">
      <FranjaSeccion titulo="Bioseguridad"
        acciones={actual.boton && <button type="button" className={BOTON_FRANJA} onClick={() => setRegistrando(true)}><Ic n="mas" /> {actual.boton}</button>} />
      <div role="tablist" aria-label="Bioseguridad" className="superficie relative -mt-16 grid grid-cols-3 gap-1 rounded-3xl p-1.5 sm:w-fit">
        {PESTANAS.map(p => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === pestana} onClick={() => elegir(p.id)}
            className={cn('flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-xs font-semibold transition-colors sm:flex-row sm:gap-2 sm:px-5 sm:text-sm',
              p.id === pestana ? 'bg-monte text-white' : 'text-gray-600 hover:bg-gray-50')}>
            <Ic n={p.icono} className="size-4" /> {p.texto}
          </button>
        ))}
      </div>
      {pestana === 'vacunaciones' && <VacunacionesFinca key={fincaActual.id} fincaId={fincaActual.id} registrando={registrando} onCerrar={() => setRegistrando(false)} />}
      {pestana === 'veterinarios' && <VeterinariosFinca key={fincaActual.id} fincaId={fincaActual.id} />}
      {pestana === 'desinfecciones' && <DesinfeccionesFinca key={fincaActual.id} fincaId={fincaActual.id} registrando={registrando} onCerrar={() => setRegistrando(false)} />}
    </div>
  )
}
