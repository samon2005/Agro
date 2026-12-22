'use client'

import { useFinca } from '@/components/agro/FincaProvider'
import { Skeleton } from '@/components/ui/skeleton'
import CalendarioSanitario from '@/components/agro/aves/calendario/CalendarioSanitario'
import FranjaSeccion from '@/components/ui/widgets/FranjaSeccion'

export default function CalendarioPage() {
  const { fincaActual, loading } = useFinca()
  if (loading || !fincaActual) return <div className="p-4 md:p-8"><Skeleton className="h-64 rounded-xl" /></div>
  return (
    <div className="space-y-5 p-4 md:p-8">
      <FranjaSeccion corta titulo="Calendario" />
      <CalendarioSanitario fincaId={fincaActual.id} />
    </div>
  )
}
