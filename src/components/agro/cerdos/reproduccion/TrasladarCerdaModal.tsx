'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Ic } from '@/components/ui/icon'
import { hoyLocal } from '@/lib/fechas'
import { nombrePuestos, usoCorralLabel, type NaveRef } from '@/lib/instalaciones'
import { navesDestino, primerPuestoLibre, trasladarCerda, type MotivoTraslado } from '@/lib/trasladosCerdas'
import type { Database } from '@/types/database'

type Reproductora = Database['public']['Tables']['reproductoras_cerdos']['Row']

const TITULO: Record<MotivoTraslado, string> = {
  parto: 'Pasar a parideras',
  destete: 'Volver a gestación',
  otro: 'Trasladar',
}

/**
 * Pasar una cerda a otra nave (José, 23 nov 2026): a parideras antes del parto,
 * de vuelta a gestación después del destete, o a donde haga falta.
 */
export default function TrasladarCerdaModal({ cerda, naves, motivo, aviso, onClose, onHecho }: {
  cerda: Reproductora
  /** Algo que conviene saber antes de trasladarla (p. ej. que aún faltan días para el parto) */
  aviso?: string | null
  /** Las naves de cría de la granja */
  naves: NaveRef[]
  motivo: MotivoTraslado
  onClose: () => void
  onHecho: () => void
}) {
  const supabase = createClient()
  const opciones = navesDestino(naves, motivo, cerda.ubicacion_id)
  const [naveId, setNaveId] = useState(opciones[0]?.id ?? '')
  const [puesto, setPuesto] = useState('')
  const [fecha, setFecha] = useState(hoyLocal())
  const [guardando, setGuardando] = useState(false)
  const nave = opciones.find(n => n.id === naveId) ?? null
  const nombrePuesto = nombrePuestos(nave?.uso)?.replace(/s$/, '') ?? null
  const conPuestos = !!(nave?.puestos && nombrePuesto)

  // Se propone el primer puesto libre de la nave elegida
  useEffect(() => {
    if (!nave) return
    let vigente = true
    primerPuestoLibre(supabase, nave).then(p => { if (vigente) setPuesto(p != null ? String(p) : '') })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naveId])

  async function guardar() {
    if (!nave) { toast.error('Elige la nave a la que pasa'); return }
    const n = conPuestos && puesto.trim() ? Number(puesto) : null
    if (n != null && !Number.isInteger(n)) { toast.error(`Escribe el número de la ${nombrePuesto}`); return }
    if (fecha > hoyLocal()) { toast.error('El traslado no puede ser en una fecha futura'); return }
    setGuardando(true)
    const { error } = await trasladarCerda(supabase, { cerda, hacia: nave, puesto: n, motivo, fecha })
    setGuardando(false)
    if (error) { toast.error(error); return }
    toast.success(`${cerda.codigo} pasó a ${nave.nombre}${n != null ? ` · ${nombrePuesto} ${n}` : ''}`)
    onHecho()
    onClose()
  }

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle><Ic n="flecha" /> {TITULO[motivo]} · {cerda.codigo}</DialogTitle>
          <p className="text-sm text-gray-500">
            {motivo === 'parto' ? 'La cerda va a parir en la nave de parideras: allí se registra el parto, la lactancia y el destete.'
              : motivo === 'destete' ? 'Ya se destetó: vuelve a gestación para su próximo celo y servicio.'
              : 'La cerda sigue con su historia; solo cambia de nave.'}
          </p>
        </DialogHeader>
        {aviso && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"><Ic n="alerta" /> {aviso}</p>
        )}
        {opciones.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            No hay otra nave de cría. Agrégala en <strong>Naves y finca</strong>.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Pasa a</Label>
              <select value={naveId} onChange={e => setNaveId(e.target.value)} className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                {opciones.map(n => <option key={n.id} value={n.id}>{n.nombre} · {usoCorralLabel(n.uso)?.toLowerCase() ?? 'sin tipo'}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {conPuestos && (
                <div className="space-y-1">
                  <Label className="capitalize">{nombrePuesto}</Label>
                  <Input inputMode="numeric" placeholder={`1 a ${nave!.puestos}`} value={puesto} onChange={e => setPuesto(e.target.value)} />
                </div>
              )}
              <div className="space-y-1">
                <Label>Fecha</Label>
                <Input type="date" max={hoyLocal()} value={fecha} onChange={e => setFecha(e.target.value)} />
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={guardar} disabled={guardando || opciones.length === 0}>{guardando ? 'Trasladando…' : 'Trasladar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
