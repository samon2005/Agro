'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import CrearFincaModal from '@/components/agro/CrearFincaModal'
import EditarFincaModal from '@/components/agro/EditarFincaModal'
import TableroInicio from '@/components/agro/resumen/TableroInicio'
import RegistroGuiado from '@/components/agro/resumen/RegistroGuiado'
import AvisoImportados from '@/components/agro/comun/AvisoImportados'
import ResumenHistorico from '@/components/agro/resumen/ResumenHistorico'
import ResumenFincasAdmin from '@/components/agro/admin/ResumenFincasAdmin'
import { useEsAdmin } from '@/components/agro/RolProvider'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EVENTO_DATOS_FINCA } from '@/components/agro/BarraSuperior'

export default function DashboardPage() {
  const { fincas, fincaActual, loading, refetch } = useFinca()
  const esAdmin = useEsAdmin()
  const [userName, setUserName] = useState('')
  const [fincaAEditar, setFincaAEditar] = useState<typeof fincas[number] | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      const name = (user?.user_metadata?.full_name as string)?.split(' ')[0] ?? 'Zootecnista'
      setUserName(name)
    })
  }, [])

  // «Datos de la finca» del menú de la cuenta abre aquí la ventana (ahí mismo está eliminar la finca)
  useEffect(() => {
    if (!fincaActual) return
    const abrir = () => setFincaAEditar(fincaActual)
    window.addEventListener(EVENTO_DATOS_FINCA, abrir)
    if (new URLSearchParams(window.location.search).get('datos') === 'finca') {
      abrir()
      window.history.replaceState(null, '', '/dashboard')
    }
    return () => window.removeEventListener(EVENTO_DATOS_FINCA, abrir)
  }, [fincaActual])

  if (loading) return <DashboardSkeleton />
  // El administrador no tiene finca propia: su Resumen son las fincas a su cargo
  if (esAdmin && !fincaActual) return <ResumenFincasAdmin nombre={userName} />

  return (
    <>
      {fincaAEditar && (
        <EditarFincaModal
          open={!!fincaAEditar}
          onClose={() => setFincaAEditar(null)}
          finca={fincaAEditar}
          onUpdated={refetch}
          onDeleted={() => setFincaAEditar(null)}
        />
      )}

      <CrearFincaModal open={!loading && !esAdmin && fincas.length === 0} onCreated={refetch} />

      <div className="p-4 md:p-8">
        {fincaActual && !fincaActual.sin_registro_ventas ? (<>
          <TableroInicio
            finca={fincaActual}
            fincas={fincas}
            nombre={userName}
            avisos={<>
              <RegistroGuiado key={fincaActual.id} onEditarFinca={() => setFincaAEditar(fincaActual)} />
              <AvisoImportados fincaId={fincaActual.id} />
            </>}
            onEditarFinca={() => setFincaAEditar(fincaActual)}
            onEditarOtra={f => setFincaAEditar(f)}
          />
        </>) : fincaActual ? (<>
          <h1 className="mb-5 text-2xl text-gray-900 md:text-3xl">Bienvenido, {userName}</h1>
          <RegistroGuiado key={fincaActual.id} onEditarFinca={() => setFincaAEditar(fincaActual)} />
          <ResumenHistorico fincaId={fincaActual.id} />
        </>) : (
          <EmptyState message="No hay fincas registradas" hint="Se abrirá el formulario de creación" />
        )}
      </div>
    </>
  )
}

function EmptyState({ message, hint }: { message: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <Badge variant="secondary" className="mb-2 text-xs">Sin datos</Badge>
      <p className="text-sm font-medium text-gray-600">{message}</p>
      <p className="text-xs text-gray-400 mt-1">{hint}</p>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="p-4 md:p-8 space-y-6">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
    </div>
  )
}
