'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { todasLasFilas } from '@/lib/todasLasFilas'
import { avisoCostoVinculado } from '@/lib/eliminarConAviso'
import { useVerDinero } from '@/components/agro/RolProvider'
import PantallaVacia from '@/components/agro/comun/PantallaVacia'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Ic } from '@/components/ui/icon'
import RegistrarDesinfeccionModal from '../sanitario/RegistrarDesinfeccionModal'
import type { Database } from '@/types/database'

type Desinfeccion = Database['public']['Tables']['desinfecciones_aves']['Row']
type Lote = { id: string; nombre: string; aves_actuales: number; estado: string }

const fecha = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
const cop = (n: number) => n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

/** CB-161: las desinfecciones de todos los galpones, con la misma tabla que tenía cada uno */
export default function DesinfeccionesFinca({ fincaId, registrando, onCerrar }: { fincaId: string; registrando: boolean; onCerrar: () => void }) {
  const [supabase] = useState(createClient)
  const verDinero = useVerDinero()
  const [datos, setDatos] = useState<{ lotes: Lote[]; filas: Desinfeccion[] } | null>(null)
  const [editando, setEditando] = useState<Desinfeccion | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const [l, d] = await Promise.all([
      supabase.from('lotes_aves').select('id, nombre, aves_actuales, estado').eq('finca_id', fincaId).order('nombre'),
      todasLasFilas((a, b) => supabase.from('desinfecciones_aves').select('*').eq('finca_id', fincaId).order('id').range(a, b)),
    ])
    if (l.error) toast.error('No se pudieron cargar las desinfecciones')
    setDatos({ lotes: l.data ?? [], filas: [...(d.data ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha)) })
  }, [supabase, fincaId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar() }, [cargar])

  if (!datos) return <Skeleton className="h-40 w-full rounded-3xl" />
  const activos = datos.lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido')

  async function eliminar(id: string) {
    if (confirmando !== id) {
      setConfirmando(id)
      const aviso = await avisoCostoVinculado(supabase, 'desinfeccion_id', id)
      if (aviso) toast.warning(aviso)
      return
    }
    setConfirmando(null)
    const { error } = await supabase.from('desinfecciones_aves').delete().eq('id', id)
    if (error) { toast.error('No se pudo eliminar la desinfección'); return }
    toast.success('Desinfección eliminada')
    cargar()
  }

  return (
    <>
      {datos.filas.length === 0 ? <PantallaVacia corta icono="desinfeccion" titulo="Sin desinfecciones registradas" /> : (
        <Card><CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Galpón</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Dosis</TableHead>
                <TableHead>Responsable</TableHead>
                {verDinero && <TableHead className="text-right">Costo</TableHead>}
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {datos.filas.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="text-sm">{fecha(d.fecha)}</TableCell>
                  <TableCell className="text-sm">{datos.lotes.find(l => l.id === d.lote_id)?.nombre ?? '—'}</TableCell>
                  <TableCell className="text-sm font-medium">{d.producto}</TableCell>
                  <TableCell className="text-sm text-gray-500">{d.dosis ?? '—'}</TableCell>
                  <TableCell className="text-sm text-gray-500">{d.responsable ?? '—'}</TableCell>
                  {verDinero && <TableCell className="text-right text-sm">{d.costo ? cop(d.costo) : '—'}</TableCell>}
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" aria-label={`Editar ${d.producto}`} onClick={() => setEditando(d)}><Ic n="editar" /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Eliminar ${d.producto}`} onBlur={() => setConfirmando(null)} onClick={() => eliminar(d.id)}
                        className={confirmando === d.id ? 'h-7 bg-red-600 px-2 text-xs text-white hover:bg-red-700 hover:text-white' : 'h-7 px-2 text-xs text-red-600'}>
                        {confirmando === d.id ? '¿Confirmar?' : <Ic n="borrar" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent></Card>
      )}
      {(registrando || editando) && (
        <RegistrarDesinfeccionModal open onClose={() => { setEditando(null); onCerrar() }} fincaId={fincaId}
          loteId={editando?.lote_id ?? (activos.length === 1 ? activos[0].id : '')} galpones={editando ? undefined : activos}
          desinfeccionExistente={editando} onCreated={cargar} />
      )}
    </>
  )
}
