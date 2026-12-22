'use client'

import { tareasManejoLechon } from '@/lib/reproduccionCerdos'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'
import { codigoLechon } from '@/lib/cerdos'
import { useConfigCerdos } from '@/lib/useConfigCerdos'
import { actualizarEstadoCerda } from '@/lib/estadoCerda'
import { fijo } from '@/lib/numeros'

type LoteCerdos = Database['public']['Tables']['lotes_cerdos']['Row']
type Reproductora = Database['public']['Tables']['reproductoras_cerdos']['Row']
type Servicio = Database['public']['Tables']['servicios_cerdos']['Row']
type Parto = Database['public']['Tables']['partos_cerdos']['Row']

interface Props {
  open: boolean
  onClose: () => void
  lote: LoteCerdos
  hembras: Reproductora[]
  servicios: Servicio[]
  servicioPreseleccionado?: Servicio | null
  /** Parto que se está corrigiendo; sin él, se registra uno nuevo */
  partoExistente?: Parto | null
  onCreated: () => void
}

const SIN_SERVICIO = '__sin_servicio__'

function defaultForm(s?: Servicio | null, parto?: Parto | null) {
  if (parto) {
    return {
      reproductora_id: parto.reproductora_id,
      servicio_id: parto.servicio_id ?? '',
      fecha_parto: parto.fecha_parto,
      nacidos_vivos: String(parto.nacidos_vivos),
      nacidos_muertos: String(parto.nacidos_muertos),
      momificados: String(parto.momificados),
      muertos_postparto: String(parto.muertos_postparto),
      peso_camada_kg: parto.peso_camada_kg != null ? String(parto.peso_camada_kg) : '',
      observaciones: parto.observaciones ?? '',
      hora_inicio: parto.hora_inicio?.slice(0, 5) ?? '',
      hora_fin: parto.hora_fin?.slice(0, 5) ?? '',
      asistido: parto.asistido == null ? '' : parto.asistido ? 'si' : 'no',
      defectos: parto.defectos ?? '',
    }
  }
  return {
    reproductora_id: s?.reproductora_id ?? '',
    servicio_id: s?.id ?? '',
    fecha_parto: hoyLocal(),
    nacidos_vivos: '',
    nacidos_muertos: '0',
    momificados: '0',
    muertos_postparto: '0',
    peso_camada_kg: '',
    observaciones: '',
    // CB-04 (opción A): la hora de inicio sale con la del momento; se puede cambiar
    hora_inicio: new Date().toTimeString().slice(0, 5),
    hora_fin: '',
    asistido: '',
    defectos: '',
  }
}

export default function RegistrarPartoModal({ open, onClose, lote, hembras, servicios, servicioPreseleccionado, partoExistente, onCreated }: Props) {
  const supabase = createClient()
  const cfg = useConfigCerdos()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(servicioPreseleccionado, partoExistente))
  // Un peso por lechón nacido vivo: la lista crece y se recorta con la cantidad
  const [pesos, setPesos] = useState<string[]>([])
  // Y el sexo de cada uno (M o H), que queda en su lechón
  const [sexos, setSexos] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    setForm(defaultForm(servicioPreseleccionado, partoExistente))
    // Al corregir un parto se traen los pesos que ya tenía
    setPesos((partoExistente?.pesos_nacimiento_kg ?? []).map(x => String(x)))
    setSexos([])
    if (partoExistente) {
      supabase.from('lechones_cerdos').select('sexo').eq('parto_id', partoExistente.id).order('numero')
        .then(({ data }) => setSexos((data ?? []).map(l => l.sexo ?? '')))
    }
  }, [open, servicioPreseleccionado, partoExistente, supabase])

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  const vivos = Number(form.nacidos_vivos) || 0
  const muertos = Number(form.nacidos_muertos) || 0
  const momias = Number(form.momificados) || 0
  const muertosPostparto = Number(form.muertos_postparto) || 0
  const totales = vivos + muertos + momias

  // La lista de pesos sigue a los nacidos vivos
  useEffect(() => {
    setPesos(prev => {
      if (vivos === prev.length) return prev
      if (vivos < prev.length) return prev.slice(0, vivos)
      return [...prev, ...Array(Math.min(vivos, 40) - prev.length).fill('')]
    })
  }, [vivos])

  const pesosLlenos = pesos.filter(x => x !== '' && Number(x) > 0).map(Number)
  // Si se pesó lechón por lechón, la camada es la suma; si no, vale lo que se escriba
  const pesoCamada = pesosLlenos.length > 0
    ? pesosLlenos.reduce((s, x) => s + x, 0)
    : (form.peso_camada_kg ? Number(form.peso_camada_kg) : null)
  const pesoPromedio = pesoCamada != null && vivos > 0
    ? pesoCamada / vivos
    : null

  // Los códigos que llevarán los lechones de esta camada, para avisarlo antes
  const madreElegida = hembras.find(h => h.id === form.reproductora_id) ?? null
  const primerNumero = (madreElegida?.numero_partos ?? 0) > 0 ? null : 1
  const codigosPrevistos = madreElegida && vivos > 0
    ? primerNumero != null
      ? `${codigoLechon(madreElegida.codigo, 1)} a ${codigoLechon(madreElegida.codigo, vivos)}`
      : `${madreElegida.codigo}-… (siguen la numeración de sus camadas anteriores)`
    : null

  // Servicios abiertos de la hembra elegida, para vincular el parto con el que corresponde
  const serviciosDeHembra = servicios.filter(s => s.reproductora_id === form.reproductora_id)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.reproductora_id) { toast.error('Selecciona la hembra que parió'); return }
    if (!form.nacidos_vivos) { toast.error('Ingresa cuántos lechones nacieron vivos'); return }

    setLoading(true)
    const servicioId = form.servicio_id && form.servicio_id !== SIN_SERVICIO ? form.servicio_id : null
    const datos = {
      reproductora_id: form.reproductora_id,
      servicio_id: servicioId,
      fecha_parto: form.fecha_parto,
      nacidos_vivos: vivos,
      nacidos_muertos: muertos,
      momificados: momias,
      muertos_postparto: muertosPostparto,
      pesos_nacimiento_kg: pesosLlenos.length > 0 ? pesosLlenos : null,
      peso_camada_kg: pesoCamada,
      hora_inicio: form.hora_inicio || null,
      hora_fin: form.hora_fin || null,
      asistido: form.asistido === '' ? null : form.asistido === 'si',
      defectos: form.defectos.trim() || null,
      observaciones: form.observaciones || null,
    }

    const { data: parto, error } = partoExistente
      ? await supabase.from('partos_cerdos').update(datos).eq('id', partoExistente.id).select('id').single()
      : await supabase.from('partos_cerdos').insert({ ...datos, lote_id: lote.id, finca_id: lote.finca_id }).select('id').single()

    // Cada lechón nacido vivo queda identificado con su código (205-01) para
    // poder seguirle el peso y la salud durante todo el ciclo.
    if (!error && parto) await sincronizarLechones(parto.id)

    if (!error && servicioId) {
      await supabase.from('servicios_cerdos').update({ estado: 'parido' }).eq('id', servicioId)
    }
    // Parto nuevo: las tareas del manejo de la camada quedan programadas (lib/reproduccionCerdos)
    if (!error && !partoExistente && vivos > 0) {
      const madre = hembras.find(h => h.id === form.reproductora_id)
      await supabase.from('tareas_operarios').insert(tareasManejoLechon(form.fecha_parto, madre?.codigo ?? 'la cerda', cfg).map(t => ({
        finca_id: lote.finca_id,
        descripcion: t.descripcion,
        fecha: t.fecha,
        prioridad: t.dia <= 2 ? 'alta' : 'normal',
        instalacion_id: lote.instalacion_id,
        notas: `Día ${t.dia} de vida. (Programada por la app al registrar el parto; los días se cambian en Parámetros.)`,
      })))
    }

    // El estado (lactante) y el número de partos salen de su historia (lib/estadoCerda)
    if (!error) {
      await actualizarEstadoCerda(supabase, form.reproductora_id, cfg)
      if (partoExistente && partoExistente.reproductora_id !== form.reproductora_id)
        await actualizarEstadoCerda(supabase, partoExistente.reproductora_id, cfg)
    }

    setLoading(false)
    if (error) { toast.error(partoExistente ? 'Error al guardar el parto' : 'Error al registrar el parto'); return }
    toast.success(partoExistente ? 'Parto actualizado' : `Parto registrado: ${vivos} nacidos vivos. Quedaron programadas las tareas de la camada.`)
    onCreated()
    onClose()
  }

  /**
   * Deja la camada con un lechón por nacido vivo. Los que ya existen conservan su
   * código; si el parto se corrige hacia abajo, se quitan los últimos que no
   * tengan nada registrado todavía.
   */
  async function sincronizarLechones(partoId: string) {
    const madre = hembras.find(h => h.id === form.reproductora_id)
    if (!madre) return

    const [{ data: existentes }, { data: deLaMadre }] = await Promise.all([
      supabase.from('lechones_cerdos').select('*').eq('parto_id', partoId).order('numero'),
      supabase.from('lechones_cerdos').select('numero').eq('madre_id', madre.id).order('numero', { ascending: false }).limit(1),
    ])
    const lechones = existentes ?? []

    // Los pesos que se escribieron se guardan en el lechón que corresponde
    for (let i = 0; i < Math.min(lechones.length, vivos); i++) {
      const peso = pesos[i] ? Number(pesos[i]) : null
      const sexo = sexos[i] || null
      if (peso !== (lechones[i].peso_nacimiento_kg != null ? Number(lechones[i].peso_nacimiento_kg) : null) || sexo !== (lechones[i].sexo ?? null)) {
        await supabase.from('lechones_cerdos')
          .update({ peso_nacimiento_kg: peso, sexo, fecha_nacimiento: form.fecha_parto })
          .eq('id', lechones[i].id)
      }
    }

    if (vivos > lechones.length) {
      let siguiente = Math.max(deLaMadre?.[0]?.numero ?? 0, ...lechones.map(l => l.numero), 0) + 1
      const nuevos = []
      for (let i = lechones.length; i < vivos; i++) {
        nuevos.push({
          finca_id: lote.finca_id,
          lote_id: lote.id,
          parto_id: partoId,
          madre_id: madre.id,
          codigo: codigoLechon(madre.codigo, siguiente),
          numero: siguiente,
          peso_nacimiento_kg: pesos[i] ? Number(pesos[i]) : null,
          sexo: sexos[i] || null,
          fecha_nacimiento: form.fecha_parto,
          estado: 'lactante',
        })
        siguiente += 1
      }
      await supabase.from('lechones_cerdos').insert(nuevos)
    } else if (vivos < lechones.length) {
      // Solo se quitan los últimos, y únicamente si no tienen historia propia
      const sobran = lechones.slice(vivos).filter(l => l.estado === 'lactante' && l.peso_destete_kg == null)
      if (sobran.length > 0) {
        await supabase.from('lechones_cerdos').delete().in('id', sobran.map(l => l.id))
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl sm:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle><Ic n="tetero" /> {partoExistente ? 'Editar parto' : 'Registrar Parto'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <Label>Hembra *</Label>
              <Select
                value={form.reproductora_id}
                // Se elige solo el servicio abierto más reciente de la cerda: sin él, el parto
                // queda suelto y la cerda sigue figurando gestante
                onValueChange={v => setForm(p => ({
                  ...p, reproductora_id: v ?? '',
                  servicio_id: servicios.filter(s => s.reproductora_id === v).sort((a, b) => b.fecha_servicio.localeCompare(a.fecha_servicio))[0]?.id ?? '',
                }))}
                items={Object.fromEntries(hembras.map(h => [h.id, `${h.codigo}${h.nombre ? ` — ${h.nombre}` : ''}`]))}
              >
                <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar hembra..." /></SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="max-h-64">
                  {hembras.map(h => (
                    <SelectItem key={h.id} value={h.id}>{h.codigo}{h.nombre ? ` — ${h.nombre}` : ''}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* CB-04: se deja parir sin servicio (cerdas de datos viejos), pero se avisa */}
            {form.reproductora_id && !partoExistente && (serviciosDeHembra.length === 0 || form.servicio_id === SIN_SERVICIO) && (
              <p className="col-span-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Esta cerda no tiene servicio registrado para este parto. Se puede guardar, pero conviene registrar primero su servicio.
              </p>
            )}
            {form.reproductora_id && serviciosDeHembra.length > 0 && (
              <div className="col-span-2 space-y-1">
                <Label>Servicio que originó el parto</Label>
                <Select
                  value={form.servicio_id}
                  onValueChange={v => set('servicio_id', v)}
                  items={{
                    [SIN_SERVICIO]: 'Sin vincular a un servicio',
                    ...Object.fromEntries(serviciosDeHembra.map(s => [
                      s.id,
                      `${new Date(s.fecha_servicio + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} — ${s.tipo === 'monta_natural' ? 'Monta' : 'Inseminación'}`,
                    ])),
                  }}
                >
                  <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar servicio..." /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} className="max-h-64">
                    <SelectItem value={SIN_SERVICIO}>Sin vincular a un servicio</SelectItem>
                    {serviciosDeHembra.map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        {new Date(s.fecha_servicio + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} — {s.tipo === 'monta_natural' ? 'Monta' : 'Inseminación'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="col-span-2 space-y-1">
              <Label>Fecha del parto</Label>
              <Input type="date" value={form.fecha_parto} onChange={e => set('fecha_parto', e.target.value)} />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-pink-200 bg-pink-50 p-4">
            <p className="text-sm font-semibold text-pink-800">Camada</p>
            {/* Las cuatro cuentas, del mismo alto y alineadas */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {([
                { campo: 'nacidos_vivos', label: 'Nacidos vivos *', ayuda: 'Los que nacen con vida' },
                { campo: 'nacidos_muertos', label: 'Nacidos muertos', ayuda: 'Muertos al nacer' },
                { campo: 'momificados', label: 'Momias', ayuda: 'Nacidos muertos momificados' },
                { campo: 'muertos_postparto', label: 'Muertos en posparto', ayuda: 'Nacieron vivos y murieron después' },
              ] as const).map(c => (
                <div key={c.campo} className="flex flex-col">
                  <Label className="text-xs">{c.label}</Label>
                  <Input
                    type="number" min="0" className="mt-1 h-10 bg-white text-base"
                    value={form[c.campo]}
                    onChange={e => set(c.campo, e.target.value)}
                  />
                  <p className="mt-1 text-[0.6875rem] leading-snug text-gray-500">{c.ayuda}</p>
                </div>
              ))}
            </div>

            {pesos.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Label className="text-xs">Peso y sexo de cada lechón al nacer</Label>
                  <span className="text-[0.6875rem] text-gray-500">
                    {pesosLlenos.length > 0
                      ? `${pesosLlenos.length} de ${pesos.length} pesados · la camada suma sola`
                      : 'Déjalos en blanco si solo tienes el peso total'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {pesos.map((peso, i) => (
                    <div key={i} className="space-y-1">
                      <Label className="text-[0.6875rem] text-gray-500">Lechón #{i + 1}</Label>
                      <div className="relative">
                        <Input
                          type="number" min="0" step="0.01" placeholder="0,00"
                          className="h-10 w-full bg-white pr-9 text-base"
                          value={peso}
                          onChange={e => setPesos(prev => prev.map((x, j) => j === i ? e.target.value : x))}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-400">kg</span>
                      </div>
                      <div className="flex gap-1">
                        {(['M', 'H'] as const).map(x => (
                          <button key={x} type="button" title={x === 'M' ? 'Macho' : 'Hembra'}
                            onClick={() => setSexos(prev => { const n = [...prev]; while (n.length <= i) n.push(''); n[i] = n[i] === x ? '' : x; return n })}
                            className={`h-6 flex-1 rounded text-[0.6875rem] font-semibold ${sexos[i] === x ? (x === 'M' ? 'bg-sky-600 text-white' : 'bg-pink-600 text-white') : 'bg-white text-gray-500 ring-1 ring-gray-200'}`}>
                            {x}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pesosLlenos.length === 0 && (
              <div className="max-w-xs space-y-1">
                <Label className="text-xs">Peso total de la camada (kg)</Label>
                <Input
                  type="number" min="0" step="0.01" className="h-10 bg-white text-base" placeholder="Ej: 18,5"
                  value={form.peso_camada_kg}
                  onChange={e => set('peso_camada_kg', e.target.value)}
                />
              </div>
            )}

            {vivos > 0 && codigosPrevistos && (
              <p className="rounded-lg bg-white px-3 py-2 text-xs text-gray-600 ring-1 ring-pink-200">
                <Ic n="cerdo" /> Cada lechón queda identificado: <strong>{codigosPrevistos}</strong>.
                Con ese código se le sigue el peso y la salud durante todo el ciclo.
              </p>
            )}
            <p className="border-t border-pink-200 pt-2 text-xs text-pink-800">
              Nacidos totales: <strong>{totales}</strong>
              {pesoCamada != null && ` · camada de ${fijo(pesoCamada, 2)} kg`}
              {pesoPromedio != null && ` · promedio por lechón ${fijo(pesoPromedio, 2)} kg`}
              {muertosPostparto > 0 && ` · quedan ${Math.max(0, vivos - muertosPostparto)} vivos`}
            </p>
            {pesoPromedio != null && pesoPromedio < 1 && (
              <p className="text-xs text-amber-700">
                <Ic n="alerta" /> Un lechón por debajo de 1 kg al nacer tiene mucho menos chance de llegar al destete.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Hora de inicio</Label>
              <Input type="time" value={form.hora_inicio} onChange={e => set('hora_inicio', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Hora de fin</Label>
              <Input type="time" value={form.hora_fin} onChange={e => set('hora_fin', e.target.value)} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>¿Necesitó asistencia?</Label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1">
                {([['no', 'No'], ['si', 'Sí'], ['', 'Sin anotar']] as const).map(([v, t]) => (
                  <button key={t} type="button" onClick={() => set('asistido', v)}
                    className={`rounded-md px-2 py-1 text-xs font-medium ${form.asistido === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>{t}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Defectos de los lechones</Label>
            <Input placeholder="Ej: 1 con hernia, 1 con patas abiertas" value={form.defectos} onChange={e => set('defectos', e.target.value)} />
          </div>

          <div className="space-y-1">
            <Label>Observaciones</Label>
            <Input placeholder="Notas del parto..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-700 text-white">
              {loading ? 'Guardando...' : partoExistente ? 'Guardar cambios' : 'Registrar parto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
