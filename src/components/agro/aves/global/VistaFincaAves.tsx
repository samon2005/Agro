'use client'

import AvisoSinVentas from '@/components/agro/comun/AvisoSinVentas'
import AvisoImportados from '@/components/agro/comun/AvisoImportados'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { useRol } from '@/components/agro/RolProvider'
import AccesoRestringido from '@/components/agro/AccesoRestringido'
import { Skeleton } from '@/components/ui/skeleton'
import HuevosFinca from './HuevosFinca'
import FranjaSeccion from '@/components/ui/widgets/FranjaSeccion'
import VentasFinca from './VentasFinca'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

interface Props {
  vista: 'huevos' | 'ventas'
}

/**
 * Los huevos y las ventas son de la finca entera, no de un galpón: por eso tienen
 * su propia página en el menú, con el conteo englobado de todos los galpones.
 */
export default function VistaFincaAves({ vista }: Props) {
  const { fincaActual, loading: fincaLoading } = useFinca()
  const rol = useRol()
  const [lotes, setLotes] = useState<LoteAves[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!fincaActual) return
    let vigente = true
    const supabase = createClient()
    supabase.from('lotes_aves').select('*').eq('finca_id', fincaActual.id)
      .in('estado', ['activo', 'preparacion']).order('nombre')
      .then(({ data }) => {
        if (!vigente) return
        setLotes(data ?? [])
        setLoading(false)
      })
    return () => { vigente = false }
  }, [fincaActual])

  if (fincaLoading || !fincaActual || loading) {
    return <div className="p-4 md:p-8"><Skeleton className="h-64 rounded-xl" /></div>
  }

  if (vista === 'ventas' && rol === 'trabajador') {
    return <div className="p-4 md:p-8"><AccesoRestringido /></div>
  }

  // Los huevos llevan la franja de la marca, con sus cifras montadas encima
  if (vista === 'huevos') {
    return (
      <div className="space-y-5 p-4 md:p-8">
        <div>
          <FranjaSeccion titulo="Huevos de la finca" detalle={`${fincaActual.nombre} · lo que ponen todos los galpones y lo que hay en bodega`} />
          <HuevosFinca fincaId={fincaActual.id} lotes={lotes} />
        </div>
        {fincaActual.sin_registro_ventas && <AvisoSinVentas donde="huevos" />}
        {!fincaActual.sin_registro_ventas && <AvisoImportados fincaId={fincaActual.id} donde="huevos" />}
      </div>
    )
  }

  return (
    <div className="space-y-5 p-4 md:p-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-medium text-gray-900">Ventas de la finca</h1>
        <p className="text-sm text-gray-500">
          {fincaActual.nombre} · ventas, pagos y encargos de toda la finca
        </p>
      </div>
      {fincaActual.sin_registro_ventas && <AvisoSinVentas donde="finanzas" />}
      {!fincaActual.sin_registro_ventas && <AvisoImportados fincaId={fincaActual.id} donde="finanzas" />}
      <VentasFinca fincaId={fincaActual.id} lotes={lotes} />
    </div>
  )
}
