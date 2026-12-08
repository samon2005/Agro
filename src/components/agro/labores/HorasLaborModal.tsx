'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label as Etiqueta } from '@/components/ui/label'
import { hoyLocal } from '@/lib/fechas'
import { LABORES, anularLabor, corregirLabor, finalizarLabor, horaCampo, horaDe, momentos, textoDuracion, type Labor } from '@/lib/labores'

/**
 * Las horas de una labor (CB-30):
 * - corregir: el Administrador o el Zootecnista cambia el día, el inicio y el fin;
 * - olvidada: la persona dice a qué hora terminó la que dejó abierta otro día.
 */
export default function HorasLaborModal({ labor, modo, onClose }: { labor: Labor; modo: 'corregir' | 'olvidada'; onClose: () => void }) {
  const [fecha, setFecha] = useState(labor.fecha)
  const [inicio, setInicio] = useState(horaCampo(labor.inicio))
  const [fin, setFin] = useState(labor.fin ? horaCampo(labor.fin) : '')
  const [guardando, setGuardando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const nombre = LABORES[labor.labor]
  const m = fecha && inicio && fin ? momentos(fecha, inicio, fin) : null

  async function guardar() {
    if (!m) { toast.error(modo === 'olvidada' ? 'Escribe a qué hora terminó' : 'Escribe el día, la hora de inicio y la de fin'); return }
    if (m.fin > new Date()) { toast.error('La hora de fin no puede ser futura'); return }
    setGuardando(true)
    const supabase = createClient()
    const { error } = modo === 'corregir' ? await corregirLabor(supabase, labor.id, m.inicio, m.fin) : await finalizarLabor(supabase, labor.id, m.fin)
    setGuardando(false)
    if (error) { toast.error(error); return }
    toast.success(`${nombre.t}: ${textoDuracion((m.fin.getTime() - m.inicio.getTime()) / 60_000)}`)
    onClose()
  }

  async function anular() {
    if (!confirmando) { setConfirmando(true); return }
    setGuardando(true)
    const { error } = await anularLabor(createClient(), labor.id)
    setGuardando(false)
    if (error) { toast.error(error); return }
    toast.success('Labor anulada')
    onClose()
  }

  return (
    <Dialog open onOpenChange={v => !v && !guardando && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{modo === 'corregir' ? `Corregir ${nombre.b}` : `Finalizar ${nombre.b}`}</DialogTitle>
          <p className="text-sm text-gray-500">
            {[labor.persona, labor.lugar].filter(Boolean).join(' · ')}
            {modo === 'olvidada' && ` · empezó el ${new Date(labor.inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })} a las ${horaDe(labor.inicio)} · ¿a qué hora terminó?`}
          </p>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {modo === 'corregir' && (
            <>
              <div className="col-span-2 space-y-1"><Etiqueta>Día</Etiqueta><Input type="date" max={hoyLocal()} value={fecha} onChange={e => setFecha(e.target.value)} /></div>
              <div className="space-y-1"><Etiqueta>Hora de inicio</Etiqueta><Input type="time" value={inicio} onChange={e => setInicio(e.target.value)} /></div>
            </>
          )}
          <div className="space-y-1"><Etiqueta>Hora de fin</Etiqueta><Input type="time" value={fin} onChange={e => setFin(e.target.value)} /></div>
          {m && (
            <p className="col-span-2 text-sm text-gray-600">
              Duración: <span className="font-medium text-gray-900">{textoDuracion((m.fin.getTime() - m.inicio.getTime()) / 60_000)}</span>
              {m.fin.getDate() !== m.inicio.getDate() && ' · termina al día siguiente'}
            </p>
          )}
        </div>
        <DialogFooter className="sm:justify-between">
          <Button variant="outline" disabled={guardando} onClick={anular} className="text-red-600 hover:text-red-700">
            {confirmando ? '¿Seguro? Se borra' : 'Anular'}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" disabled={guardando} onClick={onClose}>Cancelar</Button>
            <Button disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
