'use client'

import { leerPesos, resumenPesaje, muestraSugerida } from '@/lib/engordeCerdos'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { hoyLocal } from '@/lib/fechas'
import type { Database } from '@/types/database'
import { Ic } from '@/components/ui/icon'
import { fijo } from '@/lib/numeros'

type PesoLote = Database['public']['Tables']['pesos_lote_cerdos']['Row']

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  animalesActuales: number
  /** Pesaje que se está editando; si no viene, se registra uno nuevo */
  pesoExistente?: PesoLote | null
  onCreated: () => void
}

function defaultForm(animalesActuales: number, p?: PesoLote | null) {
  return {
    fecha: p?.fecha ?? hoyLocal(),
    peso_promedio: p ? String(p.peso_promedio) : '',
    peso_minimo: p?.peso_minimo != null ? String(p.peso_minimo) : '',
    peso_maximo: p?.peso_maximo != null ? String(p.peso_maximo) : '',
    numero_pesados: p?.numero_pesados != null ? String(p.numero_pesados) : String(animalesActuales),
    metodo: p?.metodo ?? 'manual',
    observaciones: p?.observaciones ?? '',
    // José: se pesa cada cerdo y luego el promedio
    pesos_individuales: (p?.pesos_individuales ?? []).map(x => String(x).replace('.', ',')).join(' '),
  }
}

export default function RegistrarPesoModal({ open, onClose, loteId, fincaId, animalesActuales, pesoExistente, onCreated }: Props) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(animalesActuales, pesoExistente))

  useEffect(() => {
    if (open) setForm(defaultForm(animalesActuales, pesoExistente))
  }, [open, animalesActuales, pesoExistente])

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  const individuales = leerPesos(form.pesos_individuales)
  const resumen = resumenPesaje(individuales)
  const sugerida = muestraSugerida(animalesActuales)
  const uniformidad = resumen ? null : form.peso_minimo && form.peso_maximo && form.peso_promedio
    ? (() => {
        const rango = Number(form.peso_maximo) - Number(form.peso_minimo)
        const pct = (rango / Number(form.peso_promedio)) * 100
        return pct
      })()
    : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!resumen && !form.peso_promedio) { toast.error('Escribe el peso de cada cerdo o el promedio'); return }

    setLoading(true)
    // Con los pesos de cada cerdo, el promedio, el mínimo y el máximo salen solos (lib/engordeCerdos)
    const payload = {
      fecha: form.fecha,
      peso_promedio: resumen ? Math.round(resumen.promedio * 100) / 100 : Number(form.peso_promedio),
      peso_minimo: resumen ? resumen.minimo : form.peso_minimo ? Number(form.peso_minimo) : null,
      peso_maximo: resumen ? resumen.maximo : form.peso_maximo ? Number(form.peso_maximo) : null,
      numero_pesados: resumen ? resumen.n : form.numero_pesados ? Number(form.numero_pesados) : null,
      pesos_individuales: resumen ? individuales : null,
      metodo: form.metodo,
      observaciones: form.observaciones || null,
    }
    const { error } = pesoExistente
      ? await supabase.from('pesos_lote_cerdos').update(payload).eq('id', pesoExistente.id)
      : await supabase.from('pesos_lote_cerdos').insert({ ...payload, lote_id: loteId, finca_id: fincaId })
    setLoading(false)
    if (error) { toast.error(pesoExistente ? 'Error al actualizar el pesaje' : 'Error al registrar pesaje'); return }
    toast.success(pesoExistente ? 'Pesaje actualizado' : 'Pesaje registrado')
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{pesoExistente ? 'Editar Pesaje' : 'Registrar Pesaje del Lote'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Fecha</Label>
              <Input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Método</Label>
              <Select value={form.metodo} onValueChange={v => set('metodo', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual"><Ic n="manual" /> Manual / Balanza</SelectItem>
                  <SelectItem value="bascula_dinamica"><Ic n="ajustes" /> Báscula dinámica (IoT)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Peso de cada cerdo (kg)</Label>
              <textarea rows={3} placeholder="Ej: 28,5 31 29,8 30,2 …  (separados por espacio)"
                className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                value={form.pesos_individuales} onChange={e => set('pesos_individuales', e.target.value)} />
              <p className="text-xs text-gray-500">
                {resumen
                  ? <>Pesados <strong>{resumen.n}</strong> de {animalesActuales} · promedio <strong>{fijo(resumen.promedio, 2)} kg</strong> · {resumen.minimo} a {resumen.maximo} kg · uniformidad <strong className={resumen.uniformidadPct >= 80 ? 'text-green-800' : 'text-amber-700'}>{fijo(resumen.uniformidadPct, 0)} %</strong> (dentro de ±10 % del promedio)</>
                  : sugerida < animalesActuales
                    ? `Con ${animalesActuales} cerdos basta una muestra de ${sugerida}. O deja esto vacío y escribe solo el promedio.`
                    : 'Pesa todos. O deja esto vacío y escribe solo el promedio.'}
              </p>
            </div>
            {!resumen && <>
            <div className="col-span-2 space-y-1">
              <Label>Peso promedio (kg) *</Label>
              <Input type="number" min="0" step="0.01" placeholder="Ej: 45.5" value={form.peso_promedio} onChange={e => set('peso_promedio', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Peso mínimo (kg)</Label>
              <Input type="number" min="0" step="0.01" placeholder="Min" value={form.peso_minimo} onChange={e => set('peso_minimo', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Peso máximo (kg)</Label>
              <Input type="number" min="0" step="0.01" placeholder="Max" value={form.peso_maximo} onChange={e => set('peso_maximo', e.target.value)} />
            </div>
            {uniformidad != null && (
              <div className="col-span-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
                <Ic n="grafica" /> Variación del lote: <strong>{fijo(uniformidad, 1)}%</strong> — {uniformidad < 20 ? 'Lote uniforme' : 'Lote heterogéneo'}
              </div>
            )}
            </>}
            <div className="space-y-1">
              <Label>N° animales pesados</Label>
              <Input type="number" min="0" value={resumen ? String(resumen.n) : form.numero_pesados} disabled={!!resumen} onChange={e => set('numero_pesados', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : pesoExistente ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
