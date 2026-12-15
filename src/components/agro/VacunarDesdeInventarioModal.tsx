'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Ic } from '@/components/ui/icon'
import RegistrarVacunacionModal from '@/components/agro/aves/sanitario/RegistrarVacunacionModal'
import { usePermisos } from '@/components/agro/RolProvider'

type Lote = { id: string; nombre: string; aves_actuales: number; estado: string }

/**
 * CB-114: la vacunación se inicia desde el ítem de la vacuna en el Inventario. Se elige el
 * galpón y se abre el mismo formulario de siempre (Sanitario → Vacunaciones) con la vacuna
 * ya puesta: al registrarla baja el stock del ítem (CB-113) y queda en el esquema del galpón.
 */
export default function VacunarDesdeInventarioModal({ open, onClose, fincaId, vacuna, onHecho }: {
  open: boolean
  onClose: () => void
  fincaId: string
  vacuna: string
  onHecho: () => void
}) {
  const { manejarLotes } = usePermisos()
  const [lotes, setLotes] = useState<Lote[]>([])
  const [loteId, setLoteId] = useState('')
  const [formulario, setFormulario] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoteId('')
    setFormulario(false)
    createClient().from('lotes_aves').select('id, nombre, aves_actuales, estado').eq('finca_id', fincaId)
      .in('estado', ['activo', 'preparacion']).order('nombre')
      .then(({ data }) => {
        const l = (data ?? []) as Lote[]
        setLotes(l)
        if (l.length === 1) setLoteId(l[0].id)
      })
  }, [open, fincaId])

  const lote = lotes.find(l => l.id === loteId)

  if (formulario && lote) {
    return (
      <RegistrarVacunacionModal
        open
        onClose={() => { setFormulario(false); onClose() }}
        loteId={lote.id}
        fincaId={fincaId}
        avesActuales={lote.aves_actuales}
        puedeAgregar={manejarLotes}
        vacunaInicial={vacuna}
        onCreated={onHecho}
      />
    )
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-purple-900"><Ic n="medicamento" /> Vacunar con {vacuna}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>¿A qué galpón?</Label>
            <Select value={loteId} onValueChange={v => setLoteId(v ?? '')} items={Object.fromEntries(lotes.map(l => [l.id, l.nombre]))}>
              <SelectTrigger className="w-full"><SelectValue placeholder={lotes.length ? 'Elige el galpón' : 'No hay galpones con aves'} /></SelectTrigger>
              <SelectContent>
                {lotes.map(l => <SelectItem key={l.id} value={l.id}>{l.nombre} · {l.aves_actuales.toLocaleString('es-CO')} aves</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-gray-500">Se abre el registro de la vacunación con la vacuna ya puesta. Al guardarlo, el stock baja solo.</p>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button className="flex-1 bg-purple-700 text-white hover:bg-purple-800" disabled={!lote} onClick={() => setFormulario(true)}>Continuar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
