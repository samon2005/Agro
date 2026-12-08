'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import LaborEnFormulario from '@/components/agro/labores/BotonLabor'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { hoyLocal } from '@/lib/fechas'
import type { Database } from '@/types/database'
import { resumenPesaje } from '@/lib/engordeCerdos'
import { fijo } from '@/lib/numeros'
import { Textarea } from '@/components/ui/textarea'

type Pesaje = Database['public']['Tables']['pesos_lote_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  /** Fecha en que entraron las aves: no se puede pesar antes */
  fechaEntrada: string
  avesActuales: number
  /** El pesaje que se edita; sin él se registra uno nuevo */
  pesajeExistente?: Pesaje | null
  /** Con la fecha del pesaje nuevo, para proponer el siguiente (CB-33) */
  onGuardado: (fechaNueva: string | null) => void
}

function formVacio(p?: Pesaje | null) {
  return {
    fecha: p?.fecha ?? hoyLocal(),
    pesos: p?.pesos_g?.length ? p.pesos_g.map(x => String(x).replace('.', ',')).join(' ') : '',
    observaciones: p?.observaciones ?? '',
  }
}

/**
 * Los pesos de cada ave pesada (CB-31). No se pesa todo el galpón: se toma una
 * muestra y la app saca sola aves pesadas, promedio, mínimo, máximo, uniformidad y CV.
 */
export function leerPesosAves(texto: string): { pesos: number[]; malos: string[] } {
  const partes = texto.split(/[\s;]+/).map(x => x.trim()).filter(Boolean)
  const pesos: number[] = []
  const malos: string[] = []
  for (const x of partes) {
    // Coma o punto decimal: "1029,5" o "1029.5"
    const n = Number(x.replace(',', '.'))
    if (Number.isFinite(n) && n > 0) pesos.push(n); else malos.push(x)
  }
  return { pesos, malos }
}
export default function RegistrarPesajeModal({
  open, onClose, loteId, fincaId, fechaEntrada, avesActuales, pesajeExistente, onGuardado,
}: Props) {
  const supabase = createClient()
  const [guardando, setGuardando] = useState(false)
  const [form, setForm] = useState(() => formVacio(pesajeExistente))

  useEffect(() => {
    if (open) setForm(formVacio(pesajeExistente))
    // Solo al abrir, para no borrar lo que se va escribiendo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function set(campo: keyof ReturnType<typeof formVacio>, valor: string) {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  // Muestra sugerida: el 1 % del lote, sin bajar de 50 aves ni pasar del lote
  const muestraSugerida = Math.min(avesActuales, Math.max(50, Math.ceil(avesActuales * 0.01)))
  const { pesos, malos } = leerPesosAves(form.pesos)
  const resumen = resumenPesaje(pesos)
  // Uniformidad y CV piden al menos 2 aves
  const uniformidad = resumen && resumen.n > 1 ? Math.round(resumen.uniformidadPct * 10) / 10 : null
  // Un pesaje viejo, registrado solo con el promedio: si no se escriben pesos, se queda como estaba
  const sinPesosViejo = !!pesajeExistente && !pesajeExistente.pesos_g?.length && form.pesos.trim() === ''
  const pesadas = sinPesosViejo ? pesajeExistente!.aves_pesadas : pesos.length
  const pctMuestra = avesActuales > 0 && pesadas > 0 ? (pesadas / avesActuales) * 100 : null

  async function guardar(e: React.FormEvent) {
    e.preventDefault()

    if (!form.fecha) { toast.error('Indica la fecha del pesaje'); return }
    if (form.fecha > hoyLocal()) { toast.error('No se puede registrar un pesaje en una fecha futura'); return }
    if (form.fecha < fechaEntrada) { toast.error('La fecha es anterior a la entrada de las aves al galpón'); return }
    if (malos.length > 0) { toast.error(`Revisa estos pesos: ${malos.slice(0, 5).join(', ')}. Van en gramos, mayores que 0`); return }
    if (!sinPesosViejo && !resumen) { toast.error('Escribe el peso de cada ave pesada, separados por espacio'); return }
    if (pesadas > avesActuales) { toast.error(`En el galpón hay ${avesActuales.toLocaleString('es-CO')} aves: no se pueden pesar más`); return }

    setGuardando(true)
    const payload = sinPesosViejo
      ? { fecha: form.fecha, observaciones: form.observaciones.trim() || null }
      : {
          fecha: form.fecha,
          aves_pesadas: resumen!.n,
          peso_promedio_g: Math.round(resumen!.promedio * 10) / 10,
          peso_minimo_g: resumen!.minimo,
          peso_maximo_g: resumen!.maximo,
          uniformidad_pct: uniformidad,
          pesos_g: pesos,
          observaciones: form.observaciones.trim() || null,
        }
    const { error } = pesajeExistente
      ? await supabase.from('pesos_lote_aves').update(payload).eq('id', pesajeExistente.id)
      : await supabase.from('pesos_lote_aves').insert({ ...(payload as Database['public']['Tables']['pesos_lote_aves']['Insert']), lote_id: loteId, finca_id: fincaId })
    setGuardando(false)

    if (error) {
      toast.error(error.code === '23505'
        ? 'Ese día ya tiene un pesaje: edítalo en el historial'
        : 'No se pudo guardar el pesaje')
      return
    }
    toast.success(pesajeExistente ? 'Pesaje actualizado' : 'Pesaje registrado')
    onGuardado(pesajeExistente ? null : form.fecha)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && !guardando && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{pesajeExistente ? 'Editar pesaje' : 'Registrar pesaje'}</DialogTitle>
          <p className="text-sm text-gray-500">
            Pesa una muestra de aves de distintos puntos del galpón y escribe el peso de cada una.
          </p>
        </DialogHeader>
        {/* CB-30: hora de inicio y de fin */}
        {open && !pesajeExistente && <LaborEnFormulario fincaId={fincaId} loteId={loteId} labor="pesaje" />}
        <form onSubmit={guardar} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Fecha *</Label>
              <Input type="date" min={fechaEntrada} max={hoyLocal()} value={form.fecha} onChange={e => set('fecha', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Aves pesadas</Label>
              <p className="flex h-9 items-center text-sm font-semibold tabular-nums text-gray-800">{pesadas > 0 ? pesadas.toLocaleString('es-CO') : '—'}</p>
              <p className="text-[0.6875rem] text-gray-400">
                {pctMuestra != null
                  ? `${pctMuestra.toLocaleString('es-CO', { maximumFractionDigits: 1 })} % del galpón`
                  : `Sugerido: ${muestraSugerida.toLocaleString('es-CO')} (1 % del lote, mínimo 50)`}
              </p>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Peso de cada ave (g) *</Label>
              <Textarea rows={3} placeholder="Ej: 960 975 1000 1010 1020" value={form.pesos} onChange={e => set('pesos', e.target.value)} />
              <p className="text-[0.6875rem] text-gray-400">Separados por espacio. Acepta coma o punto decimal (1029,5).</p>
              {sinPesosViejo && (
                <p className="text-xs text-amber-700">
                  Este pesaje se anotó solo con el promedio ({fijo(pesajeExistente!.peso_promedio_g, 1)} g). Si escribes los pesos, se recalcula.
                </p>
              )}
            </div>
            {resumen && (
              <div className="col-span-2 grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3 text-center text-xs">
                <div><p className="text-gray-500">Promedio</p><p className="text-sm font-semibold tabular-nums">{fijo(resumen.promedio, 1)} g</p></div>
                <div><p className="text-gray-500">Mínimo · máximo</p><p className="text-sm font-semibold tabular-nums">{fijo(resumen.minimo, 0)} · {fijo(resumen.maximo, 0)} g</p></div>
                <div>
                  <p className="text-gray-500">Uniformidad</p>
                  <p className="text-sm font-semibold tabular-nums">{uniformidad != null ? `${fijo(uniformidad, 1)} %` : '—'}</p>
                </div>
                <p className="col-span-3 text-[0.6875rem] text-gray-500">
                  {uniformidad != null
                    ? `Rango ±10 %: de ${fijo(resumen.promedio * 0.9, 1)} a ${fijo(resumen.promedio * 1.1, 1)} g · CV ${fijo(resumen.cvPct, 1)} %`
                    : 'Con un solo peso no se calcula la uniformidad'}
                </p>
              </div>
            )}
            <div className="col-span-2 space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={guardando} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando...' : pesajeExistente ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
