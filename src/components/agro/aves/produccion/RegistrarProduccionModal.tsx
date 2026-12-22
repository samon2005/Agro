'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import LaborEnFormulario from '@/components/agro/labores/BotonLabor'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Info } from '@/components/ui/info'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { fijo } from '@/lib/numeros'
import { recalcularStockAlimentoAves } from '@/lib/inventario'
import { Ic } from '@/components/ui/icon'
import { usePermisos } from '@/components/agro/RolProvider'
import { consumoVencidoEn, leerVigencias, textoConsumoVencido } from '@/lib/vigenciaConsumo'

type ProduccionDiaria = Database['public']['Tables']['produccion_diaria_aves']['Row']

const fmtFecha = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  avesActuales: number
  /** Entrada del lote al galpón: no se registran días de antes */
  fechaInicio?: string
  estadoLote?: string
  /** Lote de solo levante: nunca va a poner aquí, así que no se habla de postura */
  soloLevante?: boolean
  registroExistente?: ProduccionDiaria | null
  /** Fecha con que abre un día nuevo (un día pasado elegido en el calendario) */
  fechaSugerida?: string | null
  onCreated: () => void
}

const CAUSAS_MUERTE = [
  'Marek', 'Newcastle', 'Bronquitis', 'Gumboro', 'Laringotraqueitis',
  'Coccidiosis', 'Micoplasmosis', 'Accidente', 'Estrés calórico',
  'Picaje', 'Descarte', 'Infarto', 'Ahogamiento',
]

// Causas que no son una enfermedad: no piden tratamiento
const CAUSAS_SIN_FARMACO = new Set(['Accidente', 'Estrés calórico', 'Picaje', 'Descarte', 'Infarto', 'Ahogamiento'])

const CAUSA_A_TIPO_EVENTO: Record<string, string> = {
  'Marek': 'nervioso',
  'Newcastle': 'respiratorio',
  'Bronquitis': 'respiratorio',
  'Gumboro': 'digestivo',
  'Laringotraqueitis': 'respiratorio',
  'Coccidiosis': 'digestivo',
  'Micoplasmosis': 'respiratorio',
  'Accidente': 'otro',
  'Estrés calórico': 'otro',
  'Picaje': 'otro',
  'Descarte': 'otro',
  'Infarto': 'otro',
  'Ahogamiento': 'otro',
}

const SIN_TIPO = '__ninguno__'
const AGREGAR_CAUSA = '__agregar_causa__'

const TIPOS_EVENTO_CLINICO = [
  { value: SIN_TIPO, label: '— Ninguno' },
  { value: 'respiratorio', label: 'Respiratorio' },
  { value: 'locomotor', label: 'Locomotor' },
  { value: 'digestivo', label: 'Digestivo' },
  { value: 'reproductivo', label: 'Reproductivo' },
  { value: 'nervioso', label: 'Nervioso' },
  { value: 'piel', label: 'Piel / Plumas' },
  { value: 'otro', label: 'Otro' },
]

function defaultForm(avesActuales: number, r?: ProduccionDiaria | null, fechaSugerida?: string | null) {
  return {
    fecha: r?.fecha ?? fechaSugerida ?? hoyLocal(),
    aves_en_dia: r ? String(r.aves_en_dia ?? '') : String(avesActuales),
    huevos_c: r ? String(r.huevos_c ?? 0) : '',
    huevos_b: r ? String(r.huevos_b) : '',
    huevos_a: r ? String(r.huevos_a) : '',
    huevos_aa: r ? String(r.huevos_aa) : '',
    huevos_aaa: r ? String(r.huevos_aaa) : '',
    huevos_jumbo: r ? String(r.huevos_jumbo) : '',
    huevos_rotos: r ? String(r.huevos_rotos) : '0',
    huevos_sucios: r ? String(r.huevos_sucios) : '0',
    huevos_deformes: r ? String(r.huevos_deformes) : '0',
    huevos_podridos: r ? String(r.huevos_podridos ?? 0) : '0',
    muertes: r ? String(r.muertes) : '0',
    causa_muerte: r?.causa_muerte ?? '',
    observaciones: r?.observaciones ?? '',
    evento_tipo: '',
    evento_causa: '',
    evento_afectadas: '',
    evento_muertas: '',
    evento_descripcion: '',
  }
}

export default function RegistrarProduccionModal({ open, onClose, loteId, fincaId, avesActuales, fechaInicio, estadoLote, soloLevante, registroExistente, fechaSugerida, onCreated }: Props) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(avesActuales, registroExistente))
  const [causasPropias, setCausasPropias] = useState<string[]>([])
  const [agregandoCausa, setAgregandoCausa] = useState(false)
  const [causaNuevaTexto, setCausaNuevaTexto] = useState('')
  const [campoCausa, setCampoCausa] = useState<'muerte' | 'evento'>('evento')
  const enPreparacion = estadoLote === 'preparacion'
  // Si el día elegido ya tiene algo (por ejemplo el consumo del día de entrada),
  // se abre para completarlo en vez de bloquearlo (José, 23 nov 2026)
  const [diaGuardado, setDiaGuardado] = useState<ProduccionDiaria | null>(null)
  // CB-64: si la fecha escrita se quedó sin consumo vigente, el día en que venció
  const { manejarLotes: cambiaConsumo } = usePermisos()
  const [vencio, setVencio] = useState<{ fecha: string; hasta: string | null } | null>(null)
  const consumoVencido = !registroExistente && !diaGuardado && vencio?.fecha === form.fecha ? vencio.hasta : null

  useEffect(() => {
    if (!open || registroExistente || !form.fecha) return
    let vigente = true
    const fecha = form.fecha
    leerVigencias(supabase, loteId, fecha).then(filas => { if (vigente) setVencio({ fecha, hasta: consumoVencidoEn(filas, fecha) }) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, registroExistente, form.fecha, loteId])

  useEffect(() => {
    if (open) { setForm(defaultForm(avesActuales, registroExistente, fechaSugerida)); setAgregandoCausa(false); setCausaNuevaTexto(''); setDiaGuardado(null) }
  }, [open, avesActuales, registroExistente, fechaSugerida])

  useEffect(() => {
    if (!open || registroExistente || !form.fecha) return
    let vigente = true
    const fecha = form.fecha
    supabase.from('produccion_diaria_aves').select('*').eq('lote_id', loteId).eq('fecha', fecha).maybeSingle()
      .then(({ data }) => {
        if (!vigente) return
        setDiaGuardado(data ?? null)
        // Se carga lo que ya tiene ese día para completarlo sin perder nada
        if (data) setForm(prev => ({ ...defaultForm(avesActuales, data), aves_en_dia: data.aves_en_dia != null ? String(data.aves_en_dia) : prev.aves_en_dia }))
      })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, registroExistente, form.fecha, loteId])

  // El evento clínico que ya tiene el día vuelve al formulario: guardar reemplaza
  // los eventos del día, y así no se pierde al completar o corregir el día
  const idDia = registroExistente?.id ?? diaGuardado?.id ?? null
  useEffect(() => {
    if (!open || !idDia) return
    let vigente = true
    supabase.from('eventos_clinicos_aves').select('tipo_evento, causa, aves_afectadas, aves_muertas, descripcion')
      .eq('produccion_id', idDia).eq('origen', 'clinico').order('created_at').limit(1).maybeSingle()
      .then(({ data }) => {
        if (!vigente || !data) return
        setForm(prev => ({
          ...prev,
          evento_tipo: data.tipo_evento ?? '', evento_causa: data.causa ?? '',
          evento_afectadas: data.aves_afectadas != null ? String(data.aves_afectadas) : '',
          evento_muertas: data.aves_muertas != null ? String(data.aves_muertas) : '',
          evento_descripcion: data.descripcion ?? '',
        }))
      })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, idDia])

  // Causas que la finca ha añadido antes, para reusarlas
  useEffect(() => {
    if (!open) return
    supabase.from('causas_clinicas_aves').select('nombre').eq('finca_id', fincaId).order('nombre')
      .then(({ data }) => setCausasPropias((data ?? []).map(c => c.nombre)))
  }, [open, fincaId, supabase])

  async function guardarCausaNueva() {
    const nombre = causaNuevaTexto.trim()
    if (!nombre) return
    const { error } = await supabase.from('causas_clinicas_aves').upsert(
      { finca_id: fincaId, nombre }, { onConflict: 'finca_id,nombre' }
    )
    if (error) { toast.error('Error al guardar la causa'); return }
    setCausasPropias(prev => prev.includes(nombre) ? prev : [...prev, nombre].sort())
    setForm(prev => campoCausa === 'muerte'
      ? { ...prev, causa_muerte: nombre }
      : { ...prev, evento_causa: nombre })
    setCausaNuevaTexto('')
    setAgregandoCausa(false)
    toast.success(`Causa "${nombre}" agregada`)
  }

  // El evento clínico va recogido; se abre solo si el día ya tiene uno o si se está agregando una causa
  const conEvento = Boolean((form.evento_tipo && form.evento_tipo !== SIN_TIPO) || form.evento_causa || form.evento_descripcion)

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  // Sin repetidas y sin "Otra": si la causa no está en la lista se usa "+ Añadir causa",
  // que la guarda con su nombre real en vez de dejarla como un genérico.
  const causasDisponibles = [...new Set([...CAUSAS_MUERTE, ...causasPropias])]

  const totalHuevos = (Number(form.huevos_c) || 0) + (Number(form.huevos_b) || 0) + (Number(form.huevos_a) || 0) + (Number(form.huevos_aa) || 0) + (Number(form.huevos_aaa) || 0) + (Number(form.huevos_jumbo) || 0)

  const postura = form.aves_en_dia && totalHuevos > 0 && Number(form.aves_en_dia) > 0
    ? ((totalHuevos / Number(form.aves_en_dia)) * 100)
    : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // Días anteriores sí (para cargar la historia del lote), pero no futuros ni de antes de la entrada
    if (!form.fecha) { toast.error('Indica la fecha del día'); return }
    if (form.fecha > hoyLocal()) { toast.error('No se registran días futuros'); return }
    if (fechaInicio && form.fecha < fechaInicio) {
      toast.error(`El lote entró el ${fmtFecha(fechaInicio)}: para registrar días de antes, cambia la fecha de entrada en Configurar galpón`)
      return
    }

    const defectuosos = (Number(form.huevos_rotos) || 0) + (Number(form.huevos_sucios) || 0) + (Number(form.huevos_deformes) || 0) + (Number(form.huevos_podridos) || 0)
    if (!enPreparacion && defectuosos > totalHuevos) {
      toast.error('Rotos, sucios, deformes y podridos juntos no pueden superar el total de huevos puestos')
      return
    }

    setLoading(true)
    const { data: existing } = await supabase
      .from('produccion_diaria_aves')
      .select('id, muertes, causa_muerte, huevos_totales')
      .eq('lote_id', loteId)
      .eq('fecha', form.fecha)
      .maybeSingle()

    // Un día nuevo nunca reemplaza a otro ya registrado: se edita desde el historial
    if (existing && existing.id !== registroExistente?.id && existing.id !== diaGuardado?.id) {
      setLoading(false)
      toast.error(`El ${fmtFecha(form.fecha)} ya está registrado: búscalo en el historial y edítalo ahí`)
      return
    }

    if (!existing) {
      const hasta = consumoVencidoEn(await leerVigencias(supabase, loteId, form.fecha), form.fecha)
      if (hasta) { setLoading(false); toast.error(textoConsumoVencido(hasta, cambiaConsumo)); return }
    }

    // Lo que ya estaba registrado para ese día, para calcular las diferencias
    // contra el inventario de huevos y contra las aves vivas del galpón.
    const { data: eventosPrevios } = existing
      ? await supabase.from('eventos_clinicos_aves').select('id, aves_muertas').eq('produccion_id', existing.id)
      : { data: null }
    const muertasEventosPrevias = (eventosPrevios ?? []).reduce((s, ev) => s + (ev.aves_muertas ?? 0), 0)

    const payload = {
      lote_id: loteId,
      finca_id: fincaId,
      fecha: form.fecha,
      huevos_totales: enPreparacion ? 0 : totalHuevos,
      huevos_c: enPreparacion ? 0 : Number(form.huevos_c) || 0,
      huevos_b: enPreparacion ? 0 : Number(form.huevos_b) || 0,
      huevos_a: enPreparacion ? 0 : Number(form.huevos_a) || 0,
      huevos_aa: enPreparacion ? 0 : Number(form.huevos_aa) || 0,
      huevos_aaa: enPreparacion ? 0 : Number(form.huevos_aaa) || 0,
      huevos_jumbo: enPreparacion ? 0 : Number(form.huevos_jumbo) || 0,
      huevos_rotos: enPreparacion ? 0 : Number(form.huevos_rotos) || 0,
      huevos_sucios: enPreparacion ? 0 : Number(form.huevos_sucios) || 0,
      huevos_deformes: enPreparacion ? 0 : Number(form.huevos_deformes) || 0,
      huevos_podridos: enPreparacion ? 0 : Number(form.huevos_podridos) || 0,
      aves_en_dia: enPreparacion ? null : Number(form.aves_en_dia) || null,
      muertes: Number(form.muertes) || 0,
      causa_muerte: Number(form.muertes) > 0 ? (form.causa_muerte || null) : null,
      observaciones: form.observaciones || null,
    }

    const { data: registro, error } = existing
      ? await supabase.from('produccion_diaria_aves').update(payload).eq('id', existing.id).select('id').single()
      : await supabase.from('produccion_diaria_aves').insert(payload).select('id').single()

    // Los eventos de este día se reemplazan en cada guardado en vez de acumularse:
    // así editar el día no deja copias viejas y borrarlo se los lleva en cascada.
    if (!error && registro) {
      await supabase.from('eventos_clinicos_aves').delete().eq('produccion_id', registro.id)
    }

    const causaNueva = Number(form.muertes) > 0 && form.causa_muerte
    if (!error && registro && causaNueva) {
      await supabase.from('eventos_clinicos_aves').insert({
        lote_id: loteId,
        finca_id: fincaId,
        fecha: form.fecha,
        tipo_evento: CAUSA_A_TIPO_EVENTO[form.causa_muerte] ?? 'otro',
        descripcion: `Mortalidad reportada: ${form.causa_muerte}`,
        aves_muertas: Number(form.muertes),
        causa: form.causa_muerte,
        origen: 'mortalidad',
        produccion_id: registro.id,
        // El ave ya murió: este evento no debe ofrecer tratamiento.
        requiere_medicamento: false,
      })
      toast.warning(`¡Cuidado! Muertes por ${form.causa_muerte}`)
    }

    // Basta con elegir tipo o causa: antes solo se creaba si había descripción escrita,
    // y por eso el evento no aparecía después en la pestaña de Sanidad.
    const tipoElegido = form.evento_tipo && form.evento_tipo !== SIN_TIPO ? form.evento_tipo : ''
    const hayEvento = !!(tipoElegido || form.evento_causa || form.evento_afectadas || form.evento_muertas || form.evento_descripcion.trim())
    const muertasEvento = form.evento_muertas ? Number(form.evento_muertas) : 0
    if (!error && registro && hayEvento) {
      const descripcion = form.evento_descripcion.trim()
        || form.evento_causa
        || TIPOS_EVENTO_CLINICO.find(t => t.value === tipoElegido)?.label
        || 'Evento clínico'
      const { error: errorEvento } = await supabase.from('eventos_clinicos_aves').insert({
        lote_id: loteId,
        finca_id: fincaId,
        fecha: form.fecha,
        tipo_evento: tipoElegido || 'otro',
        causa: form.evento_causa || null,
        aves_afectadas: form.evento_afectadas ? Number(form.evento_afectadas) : null,
        aves_muertas: muertasEvento || null,
        origen: 'clinico',
        produccion_id: registro.id,
        descripcion,
      })
      if (errorEvento) toast.error('El día se guardó, pero el evento clínico no')
      else toast.success('Evento clínico registrado')
    }

    // Las aves vivas bajan por las muertes del día Y por las del evento clínico:
    // las del evento son aparte, pero siguen siendo aves que ya no están.
    const muertesDelta = ((Number(form.muertes) || 0) + (hayEvento ? muertasEvento : 0))
      - ((existing?.muertes ?? 0) + muertasEventosPrevias)
    if (!error && muertesDelta !== 0) {
      await supabase
        .from('lotes_aves')
        .update({ aves_actuales: Math.max(0, avesActuales - muertesDelta) })
        .eq('id', loteId)
    }

    // Los huevos del día entran solos al inventario del galpón: la base rehace su saldo

    // El alimento del día sale del stock: se rehace la cuenta del inventario
    if (!error) await recalcularStockAlimentoAves(supabase, fincaId)

    setLoading(false)
    if (error) { toast.error('Error al guardar el registro'); return }
    toast.success(existing ? 'Registro actualizado' : 'Producción registrada')
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{registroExistente ? 'Editar día' : diaGuardado ? 'Completar el día' : enPreparacion ? (soloLevante ? 'Registrar día (levante)' : 'Registrar día (preparación)') : 'Registrar día'}</DialogTitle>
          {enPreparacion && !soloLevante && (
            <p className="text-sm text-blue-600">El lote sigue en preparación: todavía no se registran huevos.</p>
          )}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={enPreparacion ? '' : 'grid grid-cols-2 gap-4'}>
            <div className="space-y-1">
              <Label>Fecha</Label>
              <Input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} />
              {diaGuardado && (
                <p className="text-[0.6875rem] text-green-800">
                  Este día ya tiene {Number(diaGuardado.alimento_kg ?? 0) > 0 ? `el consumo (${Number(diaGuardado.alimento_kg).toLocaleString('es-CO')} kg)` : 'datos'}: completa lo demás.
                </p>
              )}
              {consumoVencido && <p className="text-xs font-medium text-red-700">{textoConsumoVencido(consumoVencido, cambiaConsumo)}</p>}
              {form.fecha && form.fecha < hoyLocal() && !registroExistente && !diaGuardado && !consumoVencido && (
                <p className="text-[0.6875rem] text-amber-700">Día anterior: pon las aves que había ese día.</p>
              )}
            </div>
            {!enPreparacion && (
              <div className="space-y-1">
                <Label>Aves en producción</Label>
                <Input type="number" min="0" value={form.aves_en_dia} onChange={e => set('aves_en_dia', e.target.value)} />
              </div>
            )}
          </div>

          {!enPreparacion && (
          <>
          <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-yellow-700">Huevos puestos por tamaño</p>
              {postura != null && (
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${postura >= 80 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  Postura: {fijo(postura, 1)} %
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">C</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_c} onChange={e => set('huevos_c', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">B</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_b} onChange={e => set('huevos_b', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">A</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_a} onChange={e => set('huevos_a', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">AA</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_aa} onChange={e => set('huevos_aa', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">AAA</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_aaa} onChange={e => set('huevos_aaa', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">JUMBO</Label>
                <Input type="number" min="0" placeholder="0" value={form.huevos_jumbo} onChange={e => set('huevos_jumbo', e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-yellow-700">Total del día: <span className="font-semibold">{totalHuevos.toLocaleString('es-CO')}</span></p>
          </div>

          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-xs font-semibold text-amber-700 mb-2">Calidad del huevo</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs">Rotos</Label>
                <Input type="number" min="0" value={form.huevos_rotos} onChange={e => set('huevos_rotos', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sucios</Label>
                <Input type="number" min="0" value={form.huevos_sucios} onChange={e => set('huevos_sucios', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Deformes</Label>
                <Input type="number" min="0" value={form.huevos_deformes} onChange={e => set('huevos_deformes', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Podridos</Label>
                <Input type="number" min="0" value={form.huevos_podridos} onChange={e => set('huevos_podridos', e.target.value)} />
              </div>
            </div>
          </div>
          </>
          )}

          <div className="space-y-1">
            <Label>Muertes</Label>
            <Input type="number" min="0" value={form.muertes} onChange={e => set('muertes', e.target.value)} />
          </div>

          {Number(form.muertes) > 0 && (
            <div className="space-y-1">
              <Label>Causa probable de muerte</Label>
              <Select
                value={form.causa_muerte}
                onValueChange={v => { if (v === AGREGAR_CAUSA) { setAgregandoCausa(true); setCampoCausa('muerte') } else set('causa_muerte', v) }}
                items={{ ...Object.fromEntries(causasDisponibles.map(c => [c, c])), [AGREGAR_CAUSA]: '+ Añadir causa...' }}
              >
                <SelectTrigger><SelectValue placeholder="Seleccionar causa..." /></SelectTrigger>
                {/* Sin alinear con el disparador: si no, la lista se recorta contra el
                    borde del modal y las últimas opciones ("Otra") quedaban fuera de vista. */}
                <SelectContent alignItemWithTrigger={false} className="max-h-64">
                  {causasDisponibles.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  <SelectItem value={AGREGAR_CAUSA}>+ Añadir causa...</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {agregandoCausa && (
            <div className="flex items-end gap-2 rounded-lg border border-gray-200 bg-white p-2">
              <div className="flex-1 space-y-1">
                <Label className="text-xs">
                  Nueva causa {campoCausa === 'muerte' ? '(para la muerte)' : '(para el evento clínico)'}
                </Label>
                <Input
                  autoFocus
                  placeholder="Ej: Golpe de calor nocturno"
                  value={causaNuevaTexto}
                  onChange={e => setCausaNuevaTexto(e.target.value)}
                />
              </div>
              <Button type="button" size="sm" onClick={guardarCausaNueva}>
                Guardar
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => { setAgregandoCausa(false); setCausaNuevaTexto('') }}>
                Cancelar
              </Button>
            </div>
          )}

          <details key={idDia ?? 'nuevo'} open={conEvento || undefined} className="group rounded-lg border border-gray-200 p-3 open:border-red-200 open:bg-red-50">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-gray-700 group-open:mb-3 group-open:text-red-700">
              <Ic n="clinico" /> Evento clínico <span className="font-normal text-gray-500">(opcional)</span>
              <span aria-hidden className="ml-auto text-gray-400 transition-transform group-open:rotate-180">▾</span>
            </summary>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Causa</Label>
                <Select
                  value={form.evento_causa}
                  onValueChange={v => { if (v === AGREGAR_CAUSA) { setAgregandoCausa(true); setCampoCausa('evento') } else set('evento_causa', v) }}
                  items={{ ...Object.fromEntries(causasDisponibles.map(c => [c, c])), [AGREGAR_CAUSA]: '+ Añadir causa...' }}
                >
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} className="max-h-64">
                    {causasDisponibles.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    <SelectItem value={AGREGAR_CAUSA}>+ Añadir causa...</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select
                  value={form.evento_tipo}
                  onValueChange={v => set('evento_tipo', v)}
                  items={Object.fromEntries(TIPOS_EVENTO_CLINICO.map(t => [t.value, t.label]))}
                >
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent>
                    {TIPOS_EVENTO_CLINICO.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Aves afectadas</Label>
                <Input type="number" min="0" placeholder="0" value={form.evento_afectadas} onChange={e => set('evento_afectadas', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Aves muertas por este evento <Info>Aparte de las muertes de arriba, que van por su propia causa</Info></Label>
                <Input type="number" min="0" placeholder="0" value={form.evento_muertas} onChange={e => set('evento_muertas', e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Descripción</Label>
                <Input placeholder="Ej: Se observaron aves con letargo..." value={form.evento_descripcion} onChange={e => set('evento_descripcion', e.target.value)} />
              </div>
            </div>
          </details>

          <div className="space-y-1">
            <Label>Observaciones</Label>
            <Input placeholder="Notas del día..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
          </div>

          {/* CB-30: hora de inicio y de fin */}
          {open && !enPreparacion && (!registroExistente || registroExistente.fecha === hoyLocal()) && <LaborEnFormulario fincaId={fincaId} loteId={loteId} labor="recoleccion" />}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
