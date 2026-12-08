'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import LaborEnFormulario from '@/components/agro/labores/BotonLabor'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { calcularFechaLiberacion } from '@/lib/sanitario'
import EncargadoSelect from '@/components/agro/EncargadoSelect'
import { useVerDinero } from '@/components/agro/RolProvider'
import { toSelectItems } from '@/lib/utils'
import type { Database } from '@/types/database'
import { hoyLocal, aFechaLocal, desdeFechaLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'

type Medicacion = Database['public']['Tables']['medicaciones_aves']['Row']
type EventoClinico = Database['public']['Tables']['eventos_clinicos_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  eventoClinicoId?: string | null
  medicacionExistente?: Medicacion | null
  onCreated: () => void
  onCrearEvento?: () => void
  /** El galpón aún no pone: el período de retiro no aplica y no se pregunta */
  enPreparacion?: boolean
}

const SIN_EVENTO = '__sin_evento__'

const VIAS = ['Agua de bebida', 'Alimento', 'Inyectable SC', 'Inyectable IM', 'Tópico', 'Spray']

const UNIDAD_POR_VIA: Record<string, string> = {
  'Agua de bebida': 'mL / L de agua',
  'Alimento': 'g / kg de alimento',
  'Inyectable SC': 'mL / ave',
  'Inyectable IM': 'mL / ave',
  'Tópico': 'mL / ave',
  'Spray': 'mL / L',
}

function defaultForm(med?: Medicacion | null) {
  const [dosisValor, dosisUnidad] = med?.dosis ? splitDosis(med.dosis) : ['', '']
  return {
    fecha_inicio: med?.fecha_inicio ?? hoyLocal(),
    fecha_fin: med?.fecha_fin ?? '',
    medicamento: med?.medicamento ?? '',
    principio_activo: med?.principio_activo ?? '',
    via_administracion: med?.via_administracion ?? '',
    dosis_valor: dosisValor,
    dosis_unidad: dosisUnidad,
    periodo_retiro_dias: med?.periodo_retiro_dias != null ? String(med.periodo_retiro_dias) : '',
    motivo: med?.motivo ?? '',
    costo: med?.costo != null ? String(med.costo) : '',
    proveedor: med?.proveedor ?? '',
    encargado: med?.veterinario ?? '',
    frecuencia_dias: '',
    hora_aplicacion: '',
    observaciones: med?.observaciones ?? '',
    evento_clinico_id: med?.evento_clinico_id ?? '',
    accion_tomada: '',
  }
}

function splitDosis(dosis: string): [string, string] {
  const match = dosis.match(/^(\S+)\s*(.*)$/)
  return match ? [match[1], match[2]] : ['', dosis]
}

export default function RegistrarMedicacionModal({ open, onClose, loteId, fincaId, eventoClinicoId, medicacionExistente, onCreated, onCrearEvento, enPreparacion }: Props) {
  const verDinero = useVerDinero()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(medicacionExistente))
  const [eventos, setEventos] = useState<EventoClinico[]>([])
  const [eventoVinculado, setEventoVinculado] = useState<EventoClinico | null>(null)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false)
  const [eliminando, setEliminando] = useState(false)

  useEffect(() => { if (open) setConfirmandoEliminar(false) }, [open])

  async function eliminarTratamiento() {
    if (!medicacionExistente) return
    if (!confirmandoEliminar) { setConfirmandoEliminar(true); return }
    setEliminando(true)
    // Los recordatorios del tratamiento se van con él
    await supabase.from('recordatorios_medicacion_aves').delete().eq('medicacion_id', medicacionExistente.id)
    const { error } = await supabase.from('medicaciones_aves').delete().eq('id', medicacionExistente.id)
    setEliminando(false)
    if (error) { toast.error('Error al eliminar el tratamiento'); return }
    toast.success('Tratamiento eliminado')
    onCreated()
    onClose()
  }

  useEffect(() => { if (open) setForm(defaultForm(medicacionExistente)) }, [open, medicacionExistente])

  useEffect(() => {
    if (!open || eventoClinicoId) return
    supabase.from('eventos_clinicos_aves').select('*').eq('lote_id', loteId).order('fecha', { ascending: false }).limit(30)
      .then(({ data }) => setEventos(data ?? []))
  }, [open, eventoClinicoId, loteId, supabase])

  useEffect(() => {
    if (!open || !eventoClinicoId) { setEventoVinculado(null); return }
    supabase.from('eventos_clinicos_aves').select('*').eq('id', eventoClinicoId).maybeSingle()
      .then(({ data }) => setEventoVinculado(data ?? null))
  }, [open, eventoClinicoId, supabase])

  const eventoActivo = eventoClinicoId
    ? eventoVinculado
    : (form.evento_clinico_id && form.evento_clinico_id !== SIN_EVENTO ? eventos.find(ev => ev.id === form.evento_clinico_id) ?? null : null)
  const sinFarmaco = eventoActivo != null && !eventoActivo.requiere_medicamento

  /**
   * Si el tratamiento nace de un evento clínico, el motivo es la razón de ese evento:
   * no se escribe aparte, se toma de su causa (o de su descripción si no tiene causa).
   */
  const motivoDelEvento = eventoActivo ? (eventoActivo.causa || eventoActivo.descripcion) : null
  const motivoFinal = motivoDelEvento ?? (form.motivo || null)

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  function setVia(via: string | null) {
    setForm(prev => ({ ...prev, via_administracion: via ?? '', dosis_unidad: (via && UNIDAD_POR_VIA[via]) ?? prev.dosis_unidad }))
  }

  const retiro = form.fecha_fin && form.periodo_retiro_dias && Number(form.periodo_retiro_dias) > 0
    ? calcularFechaLiberacion(form.fecha_fin, Number(form.periodo_retiro_dias)).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
    : null

  const sinRetiro = form.periodo_retiro_dias !== '' && Number(form.periodo_retiro_dias) === 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sinFarmaco) {
      if (!form.accion_tomada.trim()) { toast.error('Describe la acción tomada'); return }
    } else if (!form.medicamento.trim()) {
      toast.error('El medicamento es requerido'); return
    }

    const eventoFinal = eventoClinicoId
      ? eventoClinicoId
      : (form.evento_clinico_id && form.evento_clinico_id !== SIN_EVENTO ? form.evento_clinico_id : null)

    if (!medicacionExistente && !eventoClinicoId && !form.evento_clinico_id) {
      toast.warning('Registrando el tratamiento sin vincularlo a un evento clínico')
    }

    setLoading(true)
    const dosis = [form.dosis_valor, form.dosis_unidad].filter(Boolean).join(' ') || null
    const payload = sinFarmaco
      ? {
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin || null,
          medicamento: `Acción: ${form.accion_tomada.trim()}`,
          principio_activo: null,
          via_administracion: null,
          dosis: null,
          periodo_retiro_dias: null,
          motivo: motivoFinal,
          costo: form.costo ? Number(form.costo) : null,
          proveedor: form.proveedor || null,
          veterinario: form.encargado || null,
          observaciones: form.observaciones || null,
        }
      : {
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin || null,
          medicamento: form.medicamento.trim(),
          principio_activo: form.principio_activo || null,
          via_administracion: form.via_administracion || null,
          dosis,
          // En preparación las pollas no ponen: no hay huevo que retirar
          periodo_retiro_dias: enPreparacion ? null : form.periodo_retiro_dias !== '' ? Number(form.periodo_retiro_dias) : null,
          motivo: motivoFinal,
          costo: form.costo ? Number(form.costo) : null,
          proveedor: form.proveedor || null,
          veterinario: form.encargado || null,
          observaciones: form.observaciones || null,
        }
    const { data: medicacion, error } = medicacionExistente
      ? await supabase.from('medicaciones_aves').update({ ...payload, evento_clinico_id: eventoFinal }).eq('id', medicacionExistente.id).select().single()
      : await supabase.from('medicaciones_aves').insert({ ...payload, lote_id: loteId, finca_id: fincaId, evento_clinico_id: eventoFinal }).select().single()

    if (!error && !medicacionExistente && medicacion && form.costo && Number(form.costo) > 0) {
      await supabase.from('costos_lote_aves').insert({
        lote_id: loteId,
        finca_id: fincaId,
        fecha: form.fecha_inicio,
        categoria: 'sanitario',
        descripcion: `Tratamiento: ${form.medicamento.trim()}`,
        monto: Number(form.costo),
        medicacion_id: medicacion.id,
      })
    }

    if (!error && !medicacionExistente && medicacion && form.frecuencia_dias && Number(form.frecuencia_dias) > 0) {
      // Con `new Date('2026-09-07')` la fecha se lee como UTC y en Colombia caía un
      // día antes: los recordatorios arrancaban el día previo al inicio del tratamiento.
      const inicio = desdeFechaLocal(form.fecha_inicio)
      const fin = form.fecha_fin ? desdeFechaLocal(form.fecha_fin) : new Date(inicio)
      const paso = Number(form.frecuencia_dias)
      const fechas: string[] = []
      for (let d = new Date(inicio); d <= fin && fechas.length < 60; d.setDate(d.getDate() + paso)) {
        fechas.push(aFechaLocal(d))
      }
      if (fechas.length > 0) {
        await supabase.from('recordatorios_medicacion_aves').insert(
          fechas.map(fecha => ({
            medicacion_id: medicacion.id,
            lote_id: loteId,
            finca_id: fincaId,
            fecha,
            hora: form.hora_aplicacion || null,
          }))
        )
      }
    }

    setLoading(false)
    if (error) { toast.error(medicacionExistente ? 'Error al actualizar el tratamiento' : 'Error al registrar el tratamiento'); return }
    toast.success(medicacionExistente ? 'Tratamiento actualizado' : form.frecuencia_dias ? 'Tratamiento registrado con recordatorios' : 'Tratamiento registrado')
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{medicacionExistente ? 'Editar Tratamiento' : 'Registrar Tratamiento'}</DialogTitle>
        </DialogHeader>
        {/* CB-30: hora de inicio y de fin */}
        {open && !medicacionExistente && <LaborEnFormulario fincaId={fincaId} loteId={loteId} labor="tratamiento" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          {eventoClinicoId ? (
            <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
              <Ic n="enlace" /> Vinculado al evento clínico seleccionado
            </div>
          ) : !medicacionExistente && (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Evento clínico relacionado</Label>
                {onCrearEvento && (
                  <button type="button" onClick={onCrearEvento} className="text-xs text-green-700 hover:underline">
                    + Crear evento clínico primero
                  </button>
                )}
              </div>
              <Select
                value={form.evento_clinico_id}
                onValueChange={v => set('evento_clinico_id', v)}
                items={{ [SIN_EVENTO]: 'Sin evento clínico (tratamiento preventivo/rutinario)', ...toSelectItems(eventos.map(ev => ({ value: ev.id, label: `${new Date(ev.fecha + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} — ${ev.descripcion.slice(0, 40)}` }))) }}
              >
                <SelectTrigger className="w-full"><SelectValue placeholder="Selecciona un evento o marca que no aplica..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_EVENTO}>Sin evento clínico (tratamiento preventivo/rutinario)</SelectItem>
                  {eventos.map(ev => (
                    <SelectItem key={ev.id} value={ev.id}>
                      {new Date(ev.fecha + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} — {ev.descripcion.slice(0, 40)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!form.evento_clinico_id && (
                <p className="text-xs text-amber-600">Recomendado: registra primero el evento clínico que originó este tratamiento</p>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Fecha inicio *</Label>
              <Input type="date" value={form.fecha_inicio} onChange={e => set('fecha_inicio', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Fecha fin</Label>
              <Input type="date" value={form.fecha_fin} onChange={e => set('fecha_fin', e.target.value)} />
            </div>
            {sinFarmaco && (
              <div className="col-span-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                <Ic n="termometro" /> Este evento no requiere medicamento — registra la acción tomada en vez de un fármaco.
              </div>
            )}
            {sinFarmaco ? (
              <div className="col-span-2 space-y-1">
                <Label>Acción a tomar *</Label>
                <Input placeholder="Ej: Mejorar ventilación, aumentar agua fresca..." value={form.accion_tomada} onChange={e => set('accion_tomada', e.target.value)} />
              </div>
            ) : (
              <>
                <div className="col-span-2 space-y-1">
                  <Label>Medicamento *</Label>
                  <Input placeholder="Nombre del medicamento" value={form.medicamento} onChange={e => set('medicamento', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Principio activo</Label>
                  <Input placeholder="Ej: Enrofloxacina" value={form.principio_activo} onChange={e => set('principio_activo', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Vía de administración</Label>
                  <Select value={form.via_administracion} onValueChange={setVia}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>{VIAS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Dosis</Label>
                  <div className="flex gap-1.5">
                    <Input type="number" min="0" step="0.01" className="w-20" placeholder="10" value={form.dosis_valor} onChange={e => set('dosis_valor', e.target.value)} />
                    <Input placeholder="Unidad (mL/ave...)" value={form.dosis_unidad} onChange={e => set('dosis_unidad', e.target.value)} />
                  </div>
                </div>
                {!enPreparacion && (
                  <div className="space-y-1">
                    <Label>Período de retiro (días)</Label>
                    <Input type="number" min="0" placeholder="0" value={form.periodo_retiro_dias} onChange={e => set('periodo_retiro_dias', e.target.value)} />
                  </div>
                )}
                <div className="space-y-1">
                  <Label>Frecuencia de aplicación (cada cuántos días)</Label>
                  <Input type="number" min="1" placeholder="Ej: 1 (diario)" value={form.frecuencia_dias} onChange={e => set('frecuencia_dias', e.target.value)} />
                </div>
              </>
            )}
            {!sinFarmaco && form.frecuencia_dias && (
              <div className="space-y-1">
                <Label>Hora de aplicación</Label>
                <Input type="time" value={form.hora_aplicacion} onChange={e => set('hora_aplicacion', e.target.value)} />
              </div>
            )}
            {form.frecuencia_dias && form.fecha_fin && (
              <div className="col-span-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                <Ic n="campana" /> Se crearán recordatorios en la app cada {form.frecuencia_dias} día(s) hasta el fin del tratamiento para no olvidar seguir aplicándolo.
              </div>
            )}
            {!enPreparacion && sinRetiro && (
              <div className="col-span-2 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-800">
                <Ic n="check" /> Sin período de retiro — los huevos se pueden comercializar normalmente
              </div>
            )}
            {!enPreparacion && retiro && !sinRetiro && (
              <div className="col-span-2 p-2 bg-amber-50 border border-amber-300 rounded text-sm text-amber-800">
                <Ic n="alerta" /> Huevos no comercializables hasta: <strong>{retiro}</strong>
              </div>
            )}
            {motivoDelEvento ? (
              <div className="col-span-2 space-y-1">
                <Label>Motivo / Diagnóstico</Label>
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                  {motivoDelEvento}
                </div>
                <p className="text-xs text-gray-400">Viene del evento clínico: no hace falta escribirlo aquí.</p>
              </div>
            ) : (
              <div className="col-span-2 space-y-1">
                <Label>Motivo / Diagnóstico</Label>
                <Input placeholder="¿Por qué se aplica?" value={form.motivo} onChange={e => set('motivo', e.target.value)} />
              </div>
            )}
            {verDinero && (
              <div className="space-y-1">
                <Label>Costo</Label>
                <CurrencyInput placeholder="0" value={form.costo} onValueChange={v => set('costo', v)} />
              </div>
            )}
            <div className="space-y-1">
              <Label>Proveedor</Label>
              <Input placeholder="¿Dónde se compró?" value={form.proveedor} onChange={e => set('proveedor', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Encargado</Label>
              <EncargadoSelect fincaId={fincaId} value={form.encargado} onChange={v => set('encargado', v)} incluirVeterinarios />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas adicionales..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>
          {enPreparacion && !sinFarmaco && (
            <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">
              El galpón está en preparación: las pollas aún no ponen, así que no hay período de retiro que registrar.
            </p>
          )}
          <DialogFooter className="sm:justify-between">
            {medicacionExistente ? (
              <Button
                type="button"
                variant={confirmandoEliminar ? 'destructive' : 'ghost'}
                className={confirmandoEliminar ? undefined : 'text-red-700 hover:bg-red-50 hover:text-red-800'}
                disabled={eliminando}
                onClick={eliminarTratamiento}
              >
                <Ic n="borrar" /> {confirmandoEliminar ? '¿Seguro? Eliminar' : 'Eliminar tratamiento'}
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
                {loading ? 'Guardando...' : medicacionExistente ? 'Guardar cambios' : 'Registrar'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
