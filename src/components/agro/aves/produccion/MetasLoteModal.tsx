'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Ic } from '@/components/ui/icon'
import MetasSemanalesEditor from '../MetasSemanalesEditor'
import { useReferencia } from '@/lib/useReferencia'
import { useBaseFinca } from '@/lib/useBaseFinca'
import { leerMetasSemanales, metasParaGuardar, semanasDelCiclo, type MetasSemanales } from '@/lib/metasPostura'
import { metasDe, metasParaGuardarLote, metasSugeridas, type Llegada, type MetasLote } from '@/lib/registroAves'
import { resumenDeGuia } from '@/lib/lineas'
import { leerConfigAves } from '@/lib/configAves'
import { useFinca } from '@/components/agro/FincaProvider'
import { Input } from '@/components/ui/input'
import { semanaDeVida } from '@/lib/referencias'
import { cn } from '@/lib/utils'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

/**
 * El botón Metas de Producción, con dos partes (CB-77):
 * - Metas del lote: las de su propósito (antes se pedían al registrar las aves,
 *   CB-78), con lo que propone la guía al lado.
 * - Postura por semana (CB-14): al lado de cada semana se ve la guía de la línea
 *   (o la tabla base de la finca) y se puede cambiar, agregar o volver a la guía.
 *   Es el mismo dato que se edita en Configurar galpón.
 * Un solo Guardar guarda las dos.
 */
export default function MetasLoteModal({ open, onClose, lote, soloLectura, onUpdated }: {
  open: boolean
  onClose: () => void
  lote: LoteAves
  soloLectura: boolean
  onUpdated: (lote: LoteAves) => void
}) {
  // Se monta al abrir: arranca con las metas guardadas del lote
  const [metas, setMetas] = useState<MetasSemanales>(() => leerMetasSemanales(lote.metas_postura_semanal))
  const [guardando, setGuardando] = useState(false)
  const guia = useReferencia(lote.referencia_id)
  const base = useBaseFinca()
  // CB-112: en levante (todavía sin marcar el inicio de postura) no hay semanas de postura ni espacios para sus metas,
  // aunque el galpón tenga una fecha de inicio esperada
  const sinInicioDePostura = lote.estado === 'preparacion' || !lote.fecha_inicio_postura
  const semanas = sinInicioDePostura ? [] : semanasDelCiclo(lote.fecha_nacimiento, lote.fecha_inicio_postura, lote.semanas_ciclo_postura)
  const [parte, setParte] = useState<'lote' | 'postura'>('lote')
  const { fincaActual } = useFinca()
  const cfg = leerConfigAves(fincaActual?.config_aves)
  const llegada = (lote.llegada as Llegada | null) ?? null
  const definiciones = metasDe(lote.proposito, llegada)
  const guardadas = (lote.metas_lote ?? {}) as MetasLote
  const [metasLote, setMetasLote] = useState<Record<string, string>>(() =>
    Object.fromEntries(definiciones.filter(m => guardadas[m.k] != null).map(m => [m.k, String(guardadas[m.k])])))
  const sugerida = metasSugeridas({
    guia: resumenDeGuia(guia), proposito: lote.proposito, semanaFinProduccion: cfg.semanaFinProduccion,
    semanasProduccion: lote.semanas_ciclo_postura,
    semanaSalida: lote.fecha_salida_programada ? semanaDeVida(lote.fecha_nacimiento, lote.fecha_salida_programada) : null,
    aves: lote.aves_actuales,
  })

  async function guardar() {
    setGuardando(true)
    const nuevasLote = metasParaGuardarLote(metasLote, lote.proposito, llegada)
    // La semana de venta cambiada aquí ya no sigue a la salida (CB-18)
    if (nuevasLote && nuevasLote.semanaVenta != null && nuevasLote.semanaVenta !== guardadas.semanaVenta) nuevasLote.semanaVentaManual = 1
    else if (nuevasLote && guardadas.semanaVentaManual) nuevasLote.semanaVentaManual = guardadas.semanaVentaManual
    const { data, error } = await createClient().from('lotes_aves')
      .update(sinInicioDePostura ? { metas_lote: nuevasLote } : { metas_postura_semanal: metasParaGuardar(metas), metas_lote: nuevasLote })
      .eq('id', lote.id).select().single()
    setGuardando(false)
    if (error || !data) { toast.error('No se pudieron guardar las metas'); return }
    toast.success('Metas del lote guardadas')
    onUpdated(data)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle><Ic n="meta" /> Metas de {lote.nombre}</DialogTitle>
          <p className="text-sm text-gray-500">
            {soloLectura
              ? 'Las metas del lote. Este lote ya está cerrado o no te toca cambiarlas: solo se ven.'
              : 'Metas del lote y postura por semana. Un solo Guardar guarda las dos partes.'}
          </p>
        </DialogHeader>
        <div role="tablist" className="inline-flex w-fit rounded-lg bg-gray-100 p-0.5 text-sm">
          {([['lote', 'Metas del lote'], ['postura', 'Postura por semana']] as const).map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={parte === k} onClick={() => setParte(k)}
              className={cn('rounded-md px-3 py-1.5', parte === k ? 'bg-white font-medium shadow-sm' : 'text-gray-500')}>{t}</button>
          ))}
        </div>
        {parte === 'lote' ? (
          <div className="max-h-[55vh] overflow-y-auto">
            <p className="mb-2 text-xs text-gray-500">Las metas de su propósito. Al lado, lo que propone la guía.</p>
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {definiciones.map(m => (
                <label key={m.k} className="space-y-0.5 text-xs text-gray-600">
                  {m.t} <span className="text-gray-400">({m.u})</span>
                  <Input type="number" step="any" className="h-8" disabled={soloLectura}
                    placeholder={sugerida[m.k] != null ? sugerida[m.k]!.toLocaleString('es-CO') : ''}
                    value={metasLote[m.k] ?? ''} onChange={e => setMetasLote(p => ({ ...p, [m.k]: e.target.value }))} />
                  {sugerida[m.k] != null && (
                    <span className="flex items-center gap-1 text-[0.625rem] text-gray-400">
                      Guía {String(sugerida[m.k]).replace('.', ',')}
                      {!soloLectura && String(sugerida[m.k]) !== (metasLote[m.k] ?? '') && (
                        <button type="button" className="font-medium text-green-800 hover:underline"
                          onClick={() => setMetasLote(p => ({ ...p, [m.k]: String(sugerida[m.k]) }))}>Usar</button>
                      )}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>
        ) : sinInicioDePostura ? (
          <p className="rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-900">
            Marca el inicio de postura para definir las metas por semana. Cuando el galpón empiece a poner, aquí salen las semanas para escribir cada meta.
          </p>
        ) : (
          <MetasSemanalesEditor semanas={semanas} metas={metas} onChange={setMetas}
            aves={lote.aves_actuales} pico={lote.meta_postura_pct != null ? Number(lote.meta_postura_pct) : null}
            semanaInicio={semanas[0] ?? null} guia={guia} base={base} abiertoAlInicio soloLectura={soloLectura} />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{soloLectura ? 'Cerrar' : 'Cancelar'}</Button>
          {!soloLectura && (
            <Button type="button" onClick={guardar} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">
              {guardando ? 'Guardando…' : 'Guardar metas'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
