'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import CampoConMemoria, { nombreRecordado, useOrigenesAves } from '@/components/agro/CampoConMemoria'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { LLEGADAS, type Llegada } from '@/lib/registroAves'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type Costo = Database['public']['Tables']['costos_lote_aves']['Row']

const txt = (v: number | string | null | undefined) => (v == null ? '' : String(v))

/**
 * Corregir lo que se escribió al registrar las aves (José, 23 nov 2026): cómo
 * llegaron, cuántas, las de la factura, las muertas en el viaje, el costo y los
 * datos de origen. La línea, la edad, las fechas y las metas se cambian en
 * Configurar galpón; el propósito y el galpón, en Acciones del lote (llevan su historia).
 */
export default function EditarRegistroLoteModal({ lote, verDinero, onClose, onGuardado }: {
  lote: LoteAves
  /** Si puede ver y cambiar el costo del lote */
  verDinero: boolean
  onClose: () => void
  onGuardado: (lote: LoteAves) => void
}) {
  const supabase = createClient()
  const [guardando, setGuardando] = useState(false)
  // El costo de compra que se guardó al registrar (si lo hay)
  const [costo, setCosto] = useState<Costo | null>(null)
  const origenes = useOrigenesAves(lote.finca_id)
  const [form, setForm] = useState({
    llegada: (lote.llegada ?? 'pollitas_dia') as Llegada,
    // Las contadas; los lotes de antes de CB-15 no las tienen y su aves_iniciales es lo contado
    aves_iniciales: txt(lote.aves_contadas ?? lote.aves_iniciales),
    aves_facturadas: txt(lote.aves_facturadas),
    aves_muertas_llegada: txt(lote.aves_muertas_llegada),
    costo_total: '',
    origen_aves: lote.origen_aves ?? '',
    factura_remision: lote.factura_remision ?? '',
    peso_llegada_g: txt(lote.peso_llegada_g),
    uniformidad_llegada_pct: txt(lote.uniformidad_llegada_pct),
    vacunas_llegada: lote.vacunas_llegada ?? '',
    machos_pct: txt(lote.machos_pct),
    observaciones: lote.observaciones ?? '',
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(p => ({ ...p, [k]: v }))

  useEffect(() => {
    if (!verDinero) return
    let vigente = true
    supabase.from('costos_lote_aves').select('*').eq('lote_id', lote.id).eq('categoria', 'pollitas')
      .order('fecha').limit(1).maybeSingle()
      .then(({ data }) => {
        if (!vigente) return
        setCosto(data ?? null)
        if (data) setForm(p => ({ ...p, costo_total: String(Number(data.monto)) }))
      })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lote.id, verDinero])

  // CB-15: el lote arranca con las vivas = contadas − muertas en el transporte
  const contadas = Number(form.aves_iniciales) || 0
  const muertasLlegada = Number(form.aves_muertas_llegada) || 0
  const aves = Math.max(0, contadas - muertasLlegada)
  const facturadas = Number(form.aves_facturadas) || 0
  const delta = aves - lote.aves_iniciales

  async function guardar() {
    const n = (v: string) => (v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null)
    if (!(contadas > 0)) { toast.error('Escribe cuántas aves entraron'); return }
    if (muertasLlegada >= contadas) { toast.error('Las muertas en el transporte no pueden ser tantas como las contadas'); return }
    if (lote.aves_actuales + delta < 0) { toast.error(`Ya murieron o salieron ${lote.aves_iniciales - lote.aves_actuales} aves: no pueden haber entrado menos de esas`); return }
    const pct = n(form.uniformidad_llegada_pct)
    if (pct != null && (pct < 0 || pct > 100)) { toast.error('La uniformidad va de 0 a 100 %'); return }
    setGuardando(true)
    const { data, error } = await supabase.from('lotes_aves').update({
      llegada: form.llegada,
      aves_iniciales: aves,
      aves_contadas: contadas,
      // Las vivas se corrigen con la misma diferencia: lo que ya murió o salió no cambia
      aves_actuales: lote.aves_actuales + delta,
      aves_facturadas: n(form.aves_facturadas),
      aves_muertas_llegada: n(form.aves_muertas_llegada),
      origen_aves: nombreRecordado(form.origen_aves, origenes) || null,
      factura_remision: form.factura_remision.trim() || null,
      peso_llegada_g: n(form.peso_llegada_g),
      uniformidad_llegada_pct: pct,
      vacunas_llegada: form.vacunas_llegada.trim() || null,
      machos_pct: n(form.machos_pct),
      observaciones: form.observaciones.trim() || null,
    }).eq('id', lote.id).select().single()

    // El costo de compra vive en Finanzas: se corrige allí mismo
    let errCosto = false
    if (!error && verDinero) {
      const monto = Number(form.costo_total) || 0
      const descripcion = `Compra de ${aves.toLocaleString('es-CO')} aves - ${lote.nombre}`
      if (costo && monto > 0 && (Number(costo.monto) !== monto || delta !== 0)) {
        errCosto = !!(await supabase.from('costos_lote_aves').update({ monto, descripcion }).eq('id', costo.id)).error
      } else if (costo && monto === 0) {
        errCosto = !!(await supabase.from('costos_lote_aves').delete().eq('id', costo.id)).error
      } else if (!costo && monto > 0) {
        errCosto = !!(await supabase.from('costos_lote_aves').insert({
          lote_id: lote.id, finca_id: lote.finca_id, fecha: lote.fecha_inicio, categoria: 'pollitas', descripcion, monto,
        })).error
      }
    }
    setGuardando(false)
    if (error || !data) { toast.error('No se pudieron guardar los cambios'); return }
    if (errCosto) toast.error('Los datos se guardaron, pero el costo no')
    else toast.success('Datos del lote actualizados')
    onGuardado(data)
    onClose()
  }

  const boton = (activo: boolean) => cn('rounded-lg border p-2 text-left transition-colors', activo ? 'border-green-600 bg-green-50' : 'border-gray-200 hover:border-gray-300')

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle><Ic n="editar" /> Datos del registro · {lote.nombre}</DialogTitle>
          <p className="text-sm text-gray-500">Lo que se escribió al registrar las aves. La línea, la edad y las fechas están en Configurar galpón.</p>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1">
            <Label>¿Cómo llegaron las aves?</Label>
            <div className="grid grid-cols-3 gap-2">
              {LLEGADAS.map(o => (
                <button key={o.v} type="button" onClick={() => set('llegada', o.v)} aria-pressed={form.llegada === o.v} className={boton(form.llegada === o.v)}>
                  <p className="text-sm font-semibold text-gray-800">{o.t}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <Label>Aves que entraron (contadas)</Label>
            <Input type="number" min="1" value={form.aves_iniciales} onChange={e => set('aves_iniciales', e.target.value)} />
            {delta !== 0 && aves > 0 && (
              <p className="text-xs text-amber-700">Las aves de hoy pasan de {lote.aves_actuales.toLocaleString('es-CO')} a {Math.max(0, lote.aves_actuales + delta).toLocaleString('es-CO')}.</p>
            )}
          </div>
          <div className="space-y-1">
            <Label>Aves facturadas</Label>
            <Input type="number" min="0" value={form.aves_facturadas} onChange={e => set('aves_facturadas', e.target.value)} />
            {facturadas > 0 && contadas > 0 && facturadas !== contadas && (
              <p className="text-xs text-amber-700">{Math.abs(facturadas - contadas).toLocaleString('es-CO')} {facturadas > contadas ? 'menos de las facturadas' : 'más de las facturadas'}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label>Muertas en el transporte</Label>
            <Input type="number" min="0" value={form.aves_muertas_llegada} onChange={e => set('aves_muertas_llegada', e.target.value)} />
            {contadas > 0 && (
              <p className={cn('text-xs', muertasLlegada >= contadas ? 'text-red-600' : 'text-gray-500')}>
                {muertasLlegada >= contadas ? 'No pueden ser tantas como las contadas' : <>Aves vivas al ingreso: <strong>{aves.toLocaleString('es-CO')}</strong></>}
              </p>
            )}
          </div>
          {verDinero && (
            <div className="space-y-1">
              <Label>Costo del lote</Label>
              <CurrencyInput placeholder="Total pagado" value={form.costo_total} onValueChange={v => set('costo_total', v ?? '')} />
              <p className="text-xs text-gray-400">Queda en Finanzas</p>
            </div>
          )}
          <div className="col-span-2 border-t pt-3 text-sm font-medium text-gray-700">Datos de origen</div>
          <div className="space-y-1"><Label>Proveedor o incubadora</Label><CampoConMemoria value={form.origen_aves} opciones={origenes} recientes={3} onChange={v => set('origen_aves', v)} /></div>
          <div className="space-y-1"><Label>Factura o remisión</Label><Input value={form.factura_remision} onChange={e => set('factura_remision', e.target.value)} /></div>
          <div className="space-y-1"><Label>Peso promedio al llegar (g)</Label><Input type="number" min="0" value={form.peso_llegada_g} onChange={e => set('peso_llegada_g', e.target.value)} /></div>
          <div className="space-y-1"><Label>Uniformidad al llegar (%)</Label><Input type="number" min="0" max="100" value={form.uniformidad_llegada_pct} onChange={e => set('uniformidad_llegada_pct', e.target.value)} /></div>
          <div className="space-y-1"><Label>Vacunas que traen</Label><Input value={form.vacunas_llegada} onChange={e => set('vacunas_llegada', e.target.value)} /></div>
          <div className="space-y-1"><Label>Machos en el lote (%)</Label><Input type="number" min="0" max="100" step="0.1" value={form.machos_pct} onChange={e => set('machos_pct', e.target.value)} /></div>
          <div className="col-span-2 space-y-1"><Label>Observaciones</Label><Input value={form.observaciones} onChange={e => set('observaciones', e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
