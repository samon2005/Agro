'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { SECCIONES_ROL, type RolFinca, type Seccion } from '@/lib/roles'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Info } from '@/components/ui/info'

/** Lo que el administrador puede prender o apagar a cada persona */
export const SECCIONES_PERSONA: { v: Seccion; t: string; d: string }[] = [
  { v: 'resumen', t: 'Resumen', d: 'El tablero de la finca' },
  { v: 'galpones', t: 'Galpones y naves', d: 'El día a día de los animales' },
  { v: 'huevos', t: 'Huevos', d: 'La bodega de huevos' },
  { v: 'alimento', t: 'Alimento', d: 'Alimentos, consumos y programa' },
  { v: 'inventario', t: 'Inventario', d: 'Fármacos, insumos y equipos' },
  { v: 'sanidad', t: 'Calendario', d: 'Lo programado y lo hecho' },
  { v: 'historial', t: 'Historial de cría', d: 'Cerdos' },
  { v: 'reportes', t: 'Reportes', d: 'Análisis de producción' },
  { v: 'ventas', t: 'Ventas', d: 'Con precios' },
  { v: 'finanzas', t: 'Finanzas', d: 'Costos, ingresos y utilidad' },
  { v: 'nomina', t: 'Nómina', d: 'Pagos del equipo' },
  { v: 'misTareas', t: 'Mis tareas', d: 'Sus tareas y turnos' },
]

interface Props {
  fincaId: string
  persona: { id: string; full_name: string | null; rol: RolFinca; secciones?: Seccion[] | null }
  onClose: () => void
  onGuardadas: (secciones: Seccion[] | null) => void
}

export default function SeccionesPersonaModal({ fincaId, persona, onClose, onGuardadas }: Props) {
  const [marcadas, setMarcadas] = useState<Set<Seccion>>(new Set(persona.secciones ?? SECCIONES_ROL[persona.rol].filter(s => s !== 'equipo')))
  const [guardando, setGuardando] = useState(false)

  async function guardar(secciones: Seccion[] | null) {
    if (secciones && secciones.length === 0) { toast.error('Marca al menos una sección'); return }
    setGuardando(true)
    const { error } = await dbGenerico(createClient()).rpc('asignar_secciones_miembro', { p_finca: fincaId, p_perfil: persona.id, p_secciones: secciones })
    setGuardando(false)
    if (error) { toast.error(error.message); return }
    toast.success(secciones ? 'Secciones guardadas' : 'Vuelve a ver lo de su rol')
    onGuardadas(secciones)
    onClose()
  }

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>¿Dónde trabaja {persona.full_name ?? 'esta persona'}? <Info className="ml-1">Prende las secciones que va a ver. Finanzas, Ventas y Nómina muestran plata.</Info></DialogTitle></DialogHeader>
        <div className="grid gap-2 sm:grid-cols-2">
          {SECCIONES_PERSONA.map(s => {
            const si = marcadas.has(s.v)
            return (
              <label key={s.v} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${si ? 'border-green-700 bg-green-50' : 'border-gray-200'}`}>
                <input type="checkbox" className="mt-0.5 size-4" checked={si}
                  onChange={() => setMarcadas(prev => { const n = new Set(prev); if (n.has(s.v)) n.delete(s.v); else n.add(s.v); return n })} />
                <span><span className="block font-medium text-gray-900">{s.t}</span><span className="block text-xs text-gray-500">{s.d}</span></span>
              </label>
            )
          })}
        </div>
        <DialogFooter className="gap-2">
          {persona.secciones && <Button variant="ghost" disabled={guardando} onClick={() => guardar(null)}>Volver a lo de su rol</Button>}
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button disabled={guardando} onClick={() => guardar(SECCIONES_PERSONA.map(s => s.v).filter(v => marcadas.has(v)))}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
