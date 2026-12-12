'use client'

import { useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { useEsAdmin, RolFincaContext } from '@/components/agro/RolProvider'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Ic } from '@/components/ui/icon'

type FincaBasica = { id: string; nombre: string; propietario_id?: string | null }

/**
 * La eliminan su Dueño, su Administrador (CB-94, cambia CB-66) y la cuenta
 * administradora de la plataforma (CB-07); nadie más. La base pone la misma regla
 * (puede_eliminar_finca, migración 113).
 */
function usePuedeEliminarFinca(finca: FincaBasica) {
  const esAdminPlataforma = useEsAdmin()
  // El rol real en la finca que se está viendo (undefined mientras llega)
  const rolFinca = useContext(RolFincaContext)
  const [miId, setMiId] = useState<string | null>(null)
  useEffect(() => {
    let vigente = true
    createClient().auth.getUser().then(({ data: { user } }) => { if (vigente) setMiId(user?.id ?? null) })
    return () => { vigente = false }
  }, [])
  return esAdminPlataforma || (miId != null && finca.propietario_id === miId) || rolFinca === 'administrador' || rolFinca === 'propietario'
}

/** La zona de peligro: lo que se pierde, escribir el nombre y eliminar. Vacía para quien no puede. */
export function ZonaEliminarFinca({ finca, onEliminada }: { finca: FincaBasica; onEliminada: () => void }) {
  const puedeEliminar = usePuedeEliminarFinca(finca)
  const [confirmarNombre, setConfirmarNombre] = useState('')
  const [eliminando, setEliminando] = useState(false)
  const [aPerder, setAPerder] = useState<{ miembros: number; lotes: number; registros: number; ventas: number } | null>(null)

  // Lo que se pierde al eliminarla, para mostrarlo antes (migración 101)
  useEffect(() => {
    if (!puedeEliminar) return
    let vigente = true
    dbGenerico(createClient()).rpc('admin_finca_a_eliminar', { p_finca: finca.id }).then(({ data }) => {
      const f = (data as { miembros: number; lotes: number; registros: number; ventas: number }[] | null)?.[0]
      if (vigente && f) setAPerder({ miembros: Number(f.miembros), lotes: Number(f.lotes), registros: Number(f.registros), ventas: Number(f.ventas) })
    })
    return () => { vigente = false }
  }, [puedeEliminar, finca.id])

  async function eliminarFinca() {
    if (confirmarNombre.trim() !== finca.nombre.trim()) { toast.error('El nombre no coincide: no se eliminó'); return }
    setEliminando(true)
    const { error } = await dbGenerico(createClient()).rpc('eliminar_finca', { p_finca: finca.id, p_nombre: confirmarNombre })
    setEliminando(false)
    if (error) { toast.error(error.message || 'Error al eliminar la finca'); return }
    toast.success(`Finca "${finca.nombre}" eliminada`)
    onEliminada()
  }

  if (!puedeEliminar) return null
  return (
    <div className="border border-red-200 bg-red-50 rounded-lg p-3 space-y-2">
      <p className="text-sm font-semibold text-red-800"><Ic n="alerta" /> Zona de peligro</p>
      <p className="text-xs text-red-600">
        Eliminar esta finca borra para siempre todos sus galpones, corrales y lotes, con su
        producción, alimento, sanidad, equipos, ventas y costos, y la quita a todas sus personas. No se puede deshacer.
      </p>
      {aPerder && (
        <p className="text-xs font-medium text-red-700">
          Se pierden: {aPerder.lotes} {aPerder.lotes === 1 ? 'lote' : 'lotes'} · {aPerder.registros} {aPerder.registros === 1 ? 'registro diario' : 'registros diarios'} · {aPerder.ventas} {aPerder.ventas === 1 ? 'venta' : 'ventas'} · {aPerder.miembros} {aPerder.miembros === 1 ? 'persona' : 'personas'} en la finca
        </p>
      )}
      <div className="flex items-center gap-2">
        <Input
          placeholder={`Escribe "${finca.nombre}" para confirmar`}
          value={confirmarNombre}
          onChange={e => setConfirmarNombre(e.target.value)}
          className="bg-white"
        />
        <Button
          type="button"
          variant="destructive"
          disabled={eliminando || confirmarNombre.trim() !== finca.nombre.trim()}
          onClick={eliminarFinca}
        >
          {eliminando ? 'Eliminando...' : 'Eliminar finca'}
        </Button>
      </div>
    </div>
  )
}

/**
 * El botón a la vista en el Resumen: en Datos de la finca queda al final de una
 * ventana larga, y las fincas históricas no tienen esa ventana.
 */
export default function BotonEliminarFinca({ finca, onEliminada }: { finca: FincaBasica; onEliminada: () => void }) {
  const puedeEliminar = usePuedeEliminarFinca(finca)
  const [abierto, setAbierto] = useState(false)
  if (!puedeEliminar) return null
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs text-red-700 transition-colors hover:bg-red-50">
        <Ic n="alerta" /> Eliminar finca
      </button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Eliminar {finca.nombre}</DialogTitle></DialogHeader>
          <ZonaEliminarFinca finca={finca} onEliminada={() => { setAbierto(false); onEliminada() }} />
        </DialogContent>
      </Dialog>
    </>
  )
}
