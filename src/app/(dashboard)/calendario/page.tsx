'use client'

import { useFinca } from '@/components/agro/FincaProvider'
import { Skeleton } from '@/components/ui/skeleton'
import CalendarioSanitario from '@/components/agro/aves/calendario/CalendarioSanitario'

export default function CalendarioPage() {
  const { fincaActual, loading } = useFinca()
  if (loading || !fincaActual) return <div className="p-4 md:p-8"><Skeleton className="h-64 rounded-xl" /></div>
  return (
    <div className="space-y-5 p-4 md:p-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-medium text-gray-900">Calendario</h1>
        <p className="text-sm text-gray-500">
          {fincaActual.nombre} · lo programado y lo hecho: sanidad, pesajes, visitas del veterinario, ventas y el ciclo de cada galpón
        </p>
      </div>
      <CalendarioSanitario fincaId={fincaActual.id} />
    </div>
  )
}
