'use client'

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
import { fijo } from '@/lib/numeros'
import type { StockAlimentoAves } from '@/lib/inventario'
import { useReferencia } from '@/lib/useReferencia'
import { semanaDeVida } from '@/lib/referencias'
import { gramosGuiaEnSemana } from '@/lib/consumoGuia'
import MensajeGuia from './MensajeGuia'
import SugerenciaAlimento from './SugerenciaAlimento'

type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']
type ProduccionDiaria = Database['public']['Tables']['produccion_diaria_aves']['Row']
type Requerimientos = Database['public']['Tables']['requerimientos_nutricionales_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  tiposAlimento: TipoAlimento[]
  /** Consumo que se está editando; si no viene, se registra uno nuevo */
  consumoExistente?: ProduccionDiaria | null
  /** Requerimientos vigentes del lote, para mostrar lo que pide la postura */
  requerimientos?: Requerimientos | null
  /** El lote ya está poniendo huevos */
  enPostura?: boolean
  /** Aves del lote, para calcular el requerimiento del galpón completo */
  avesActuales?: number
  /** % de postura del último día registrado, para el requerimiento de producción */
  posturaFraccion?: number
  /** Consumo que rige hoy en el galpón, para avisar si cambia */
  consumoActualKg?: number | null
  /** Nombre del galpón, para el aviso a quienes reparten (CB-36) */
  nombreGalpon?: string
  /** Bodega de alimento: si el elegido no tiene existencias, se avisa y deja guardar (CB-35) */
  stock?: StockAlimentoAves[]
  /** CB-35: desde Alimento (toda la finca) se elige el galpón aquí */
  galpones?: { id: string; nombre: string; aves_actuales: number; consumo_activo_kg: number | null }[]
  /** CB-128: si no hay alimento del tipo sugerido, abre «+ Alimento» */
  onCrearAlimento?: () => void
  onCreated: () => void
}

function defaultForm(c?: ProduccionDiaria | null, aves = 0) {
  return {
    fecha: c?.fecha ?? hoyLocal(),
    tipo_alimento_id: c?.tipo_alimento_id ?? '',
    // CB-64: el último día en que rige este consumo
    consumo_hasta: c?.consumo_hasta ?? '',
    alimento_kg: c ? String(c.alimento_kg) : '',
    // CB-36: el consumo se escribe por ave (g/ave/día) o en kg del galpón
    modo: (c || aves <= 0 ? 'kg' : 'g_ave') as 'kg' | 'g_ave',
    g_ave: c && aves > 0 ? String(Math.round((Number(c.alimento_kg) * 1000 / aves) * 10) / 10) : '',
  }
}

export default function RegistrarConsumoAlimentoModal({
  open, onClose, loteId, fincaId, tiposAlimento, consumoExistente,
  requerimientos, enPostura, avesActuales: avesProp = 0, posturaFraccion = 0, consumoActualKg: consumoProp, nombreGalpon: nombreProp, stock, galpones, onCrearAlimento, onCreated,
}: Props) {
  const supabase = createClient()
  const [galponId, setGalponId] = useState(loteId)
  const elegido = galpones?.find(g => g.id === galponId)
  const loteDestino = elegido?.id ?? loteId
  const avesActuales = elegido ? elegido.aves_actuales : avesProp
  const consumoActualKg = elegido ? elegido.consumo_activo_kg : consumoProp
  const nombreGalpon = elegido ? elegido.nombre : nombreProp
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(consumoExistente, avesActuales))

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setForm(defaultForm(consumoExistente, avesActuales)); setGalponId(loteId) } }, [open, consumoExistente])

  // CB-73: la guía de la línea del galpón y la edad de las aves en "Rige desde"
  const [datosLote, setDatosLote] = useState<{ id: string; referencia_id: string | null; fecha_nacimiento: string | null } | null>(null)
  useEffect(() => {
    if (!open || !loteDestino) return
    let vigente = true
    supabase.from('lotes_aves').select('id, referencia_id, fecha_nacimiento').eq('id', loteDestino).maybeSingle()
      .then(({ data }) => { if (vigente) setDatosLote(data) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loteDestino])
  const referencia = useReferencia(datosLote?.id === loteDestino ? datosLote.referencia_id : null)
  const semanaGuia = semanaDeVida(datosLote?.fecha_nacimiento ?? null, form.fecha)
  const gramosGuia = gramosGuiaEnSemana(referencia, semanaGuia)

  // kg del día = g por ave × aves actuales ÷ 1.000 (José, CB-36)
  const kgCalculado = form.modo === 'g_ave'
    ? Math.round((Number(form.g_ave) || 0) * avesActuales / 1000 * 100) / 100
    : Number(form.alimento_kg) || 0
  // En kg del galpón, los g por ave: kg × 1.000 ÷ aves (CB-73)
  const gAve = form.modo === 'g_ave' ? Number(form.g_ave) || null
    : avesActuales > 0 && kgCalculado > 0 ? Math.round(kgCalculado * 1000 / avesActuales * 10) / 10 : null

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  async function avisarRepartidores(kg: number) {
    const galpon = nombreGalpon ?? 'El galpón'
    // Quienes tienen tareas de alimentar en la finca; si alguna nombra este galpón, solo esas personas
    const { data: tareas } = await supabase.from('tareas_operarios').select('operario_id, descripcion')
      .eq('finca_id', fincaId).ilike('descripcion', '%aliment%').not('operario_id', 'is', null)
    const todas = (tareas ?? []) as { operario_id: string; descripcion: string }[]
    const delGalpon = nombreGalpon ? todas.filter(t => t.descripcion.toLowerCase().includes(nombreGalpon.toLowerCase())) : []
    const personas = [...new Set((delGalpon.length ? delGalpon : todas).map(t => t.operario_id))]
    if (personas.length === 0) {
      toast.info('Nadie tiene tareas de alimentar en la finca: avisa a mano la nueva cantidad', { duration: 8000 })
      return
    }
    const texto = `${galpon}: ahora ${fijo(kg, kg % 1 === 0 ? 0 : 1)} kg/día de alimento`
    const { error } = await supabase.from('tareas_operarios').insert(personas.map(operario_id => ({
      finca_id: fincaId, operario_id, descripcion: texto, fecha: hoyLocal(), prioridad: 'alta' as const, repetir: 'no' as const,
      notas: 'Cambió el consumo del galpón. Reparte la nueva cantidad desde hoy.',
    })))
    if (error) toast.warning('No se pudo enviar el aviso a quienes reparten el alimento')
    else toast.success(`Aviso enviado a ${personas.length} persona${personas.length === 1 ? '' : 's'}: "${texto}"`)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.tipo_alimento_id) { toast.error('Selecciona el alimento consumido'); return }
    if (avesActuales <= 0 && form.modo === 'g_ave') { toast.error('El galpón no tiene aves: el consumo daría 0 kg'); return }
    if (form.modo === 'g_ave' && !(Number(form.g_ave) > 0)) { toast.error('Escribe los gramos por ave al día'); return }
    if (!(kgCalculado > 0)) { toast.error('Ingresa el consumo en kg'); return }
    if (!form.fecha) { toast.error('Pon desde qué fecha rige'); return }
    if (!form.consumo_hasta) { toast.error('Pon hasta cuándo rige este consumo'); return }
    if (form.consumo_hasta < form.fecha) { toast.error('"Rige hasta" no puede ser antes de la fecha desde la que rige'); return }
    const enBodega = stock?.find(x => x.tipo_alimento_id === form.tipo_alimento_id)
    if (enBodega && enBodega.bultos_disponibles <= 0) {
      toast.warning(`${enBodega.nombre} no tiene existencias en la bodega: registra una entrada de alimento`, { duration: 8000 })
    }

    setLoading(true)
    const { data: existing } = await supabase
      .from('produccion_diaria_aves')
      .select('id')
      .eq('lote_id', loteDestino)
      .eq('fecha', form.fecha)
      .maybeSingle()

    const payload = {
      alimento_kg: kgCalculado,
      tipo_alimento_id: form.tipo_alimento_id,
      consumo_hasta: form.consumo_hasta,
    }

    const { error } = existing
      ? await supabase.from('produccion_diaria_aves').update(payload).eq('id', existing.id)
      : await supabase.from('produccion_diaria_aves').insert({ ...payload, lote_id: loteDestino, finca_id: fincaId, fecha: form.fecha })

    // Este consumo queda como el activo del galpón: rige hasta que se registre otro,
    // y es el que limita cuántos kg se pueden repartir en los horarios.
    const nuevoConsumo = kgCalculado
    // Si ya hay uno definido después (se corrige uno viejo o se cubre un hueco), el de hoy no cambia
    const { count: posteriores } = await supabase.from('produccion_diaria_aves').select('id', { count: 'exact', head: true })
      .eq('lote_id', loteDestino).gt('alimento_kg', 0).gt('fecha', form.fecha).not('consumo_hasta', 'is', null)
    if (!error && !posteriores) {
      await supabase.from('lotes_aves').update({
        alimento_activo_id: form.tipo_alimento_id,
        consumo_activo_kg: nuevoConsumo,
      }).eq('id', loteDestino)

      // El consumo cambió: NO se reparte solo. Se avisa para que el usuario ajuste
      // a mano las porciones de los horarios de alimentación y revise la recolección.
      const anterior = consumoActualKg != null ? Number(consumoActualKg) : 0
      const cambio = anterior > 0 && Math.abs(nuevoConsumo - anterior) > 0.001

      const [{ count: horariosAlim }, { count: horariosRecol }] = await Promise.all([
        supabase.from('horarios_alimentacion_aves').select('id', { count: 'exact', head: true })
          .eq('lote_id', loteDestino).eq('activo', true),
        supabase.from('horarios_recoleccion_aves').select('id', { count: 'exact', head: true })
          .eq('lote_id', loteDestino).eq('activo', true),
      ])

      // CB-36: a quienes reparten el alimento de este galpón les llega la nueva cantidad (en Mis tareas)
      if (cambio || anterior === 0) await avisarRepartidores(nuevoConsumo)

      if (cambio) {
        const subio = nuevoConsumo > anterior
        toast.warning(
          `El consumo pasó de ${fijo(anterior, 1)} a ${fijo(nuevoConsumo, 1)} kg/día (${subio ? 'subió' : 'bajó'} ` +
          `${fijo(Math.abs(nuevoConsumo - anterior), 1)} kg). Ajusta manualmente las porciones de los ` +
          `${horariosAlim ?? 0} horarios de alimentación para que sumen el nuevo total.`,
          { duration: 10000 }
        )
        if ((horariosRecol ?? 0) > 0) {
          toast.warning(
            'Revisa también los horarios de recolección: si cambió el consumo, la postura puede cambiar.',
            { duration: 8000 }
          )
        }
      } else if ((horariosAlim ?? 0) === 0) {
        toast.warning(
          'Ahora registra los horarios de alimentación para repartir estos kg a lo largo del día.',
          { duration: 8000 }
        )
      }
    }

    setLoading(false)
    if (error) { toast.error('Error al registrar el consumo'); return }
    toast.success(consumoExistente ? 'Consumo actualizado' : 'Consumo de alimento registrado')
    onCreated()
    onClose()
  }

  // Lo que el lote necesita hoy: mantenimiento por ave + producción según el % de postura
  const requerimientoProduccion = requerimientos && enPostura
    ? [
        { label: 'Proteína', mant: requerimientos.mant_proteina_g, prod: requerimientos.prod_proteina_g },
        { label: 'Calcio', mant: requerimientos.mant_calcio_g, prod: requerimientos.prod_calcio_g },
        { label: 'Fósforo', mant: requerimientos.mant_fosforo_g, prod: requerimientos.prod_fosforo_g },
        { label: 'Grasa', mant: requerimientos.mant_grasa_g, prod: requerimientos.prod_grasa_g },
      ].map(n => ({ ...n, total: Number(n.mant) + Number(n.prod) * posturaFraccion }))
    : null

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{consumoExistente ? 'Editar Consumo de Alimento' : 'Registrar Consumo de Alimento'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg">
            <p className="text-sm font-semibold text-amber-800"><Ic n="alerta" /> Este consumo queda fijo hasta la fecha que pongas</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Rige para el galpón todos los días hasta &quot;Rige hasta&quot;: no hay que registrarlo a diario.
              Dos días antes se avisa para cambiarlo, y después de esa fecha no se puede registrar el día
              sin definir el nuevo. Si ya hay horarios, ajusta sus porciones a mano.
            </p>
          </div>
          {galpones && (
            <div className="space-y-1">
              <Label>Galpón *</Label>
              <select value={galponId} onChange={e => setGalponId(e.target.value)} className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                {galpones.map(g => <option key={g.id} value={g.id}>{g.nombre} · {g.aves_actuales.toLocaleString('es-CO')} aves</option>)}
              </select>
              {avesActuales <= 0 && <p className="text-xs text-amber-700">Este galpón no tiene aves.</p>}
            </div>
          )}
          {open && !consumoExistente && (
            <SugerenciaAlimento
              key={loteDestino} loteId={loteDestino} tipos={tiposAlimento} elegidoId={form.tipo_alimento_id}
              onElegir={id => set('tipo_alimento_id', id)} onCrear={onCrearAlimento}
            />
          )}
          <div className="space-y-1">
            <Label>Alimento *</Label>
            <Select
              value={form.tipo_alimento_id}
              onValueChange={v => set('tipo_alimento_id', v)}
              items={Object.fromEntries(tiposAlimento.map(t => [t.id, t.nombre]))}
            >
              <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
              <SelectContent>
                {tiposAlimento.length === 0
                  ? <div className="px-2 py-1.5 text-xs text-gray-400">Créalo primero en la pestaña Alimento</div>
                  : tiposAlimento.map(t => <SelectItem key={t.id} value={t.id}>{t.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <Label>Consumo *</Label>
              <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs">
                {([['g_ave', 'g por ave al día'], ['kg', 'kg del galpón']] as const).map(([m, t]) => (
                  <button key={m} type="button" onClick={() => set('modo', m)}
                    className={`rounded-md px-2 py-1 ${form.modo === m ? 'bg-white font-medium shadow-sm' : 'text-gray-500'}`}>{t}</button>
                ))}
              </div>
            </div>
            {form.modo === 'g_ave' ? (
              <>
                <Input type="number" min="0" step="0.1" placeholder="Ej: 112" value={form.g_ave} onChange={e => set('g_ave', e.target.value)} />
                <p className="text-xs text-gray-600">
                  {avesActuales > 0
                    ? <>= <strong>{kgCalculado.toLocaleString('es-CO', { maximumFractionDigits: 2 })} kg/día</strong> para {avesActuales.toLocaleString('es-CO')} aves ({fijo(Number(form.g_ave) || 0, 1)} g × aves ÷ 1.000)</>
                    : 'El galpón no tiene aves.'}
                </p>
              </>
            ) : (
              <>
                <Input type="number" min="0" step="any" placeholder="0,0" value={form.alimento_kg} onChange={e => set('alimento_kg', e.target.value)} />
                {gAve != null && (
                  <p className="text-xs text-gray-600">
                    = <strong>{fijo(gAve, 1)} g por ave</strong> para {avesActuales.toLocaleString('es-CO')} aves (kg × 1.000 ÷ aves)
                  </p>
                )}
                {avesActuales <= 0 && <p className="text-xs text-gray-600">El galpón no tiene aves: no se puede pasar a g por ave.</p>}
              </>
            )}
            {gramosGuia != null && (form.modo === 'g_ave' || avesActuales > 0) && (
              <p className="text-xs text-gray-600">
                La guía dice {gramosGuia.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g por ave.{' '}
                <button type="button" className="font-medium text-green-800 hover:underline"
                  onClick={() => form.modo === 'g_ave'
                    ? set('g_ave', String(Math.round(gramosGuia * 10) / 10))
                    : set('alimento_kg', String(Math.round(gramosGuia * avesActuales / 100) / 10))}>Usar</button>
              </p>
            )}
            <MensajeGuia gAve={gAve} guia={gramosGuia} semana={referencia.size > 0 ? semanaGuia : null} sinGuia={datosLote?.id === loteDestino && !datosLote.referencia_id} />
            <p className="text-xs text-gray-400">
              Es el total del galpón por día. En Horarios de alimentación decides cómo se raciona.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="consumo-desde">Rige desde *</Label>
              <Input id="consumo-desde" type="date" disabled={!!consumoExistente} value={form.fecha} onChange={e => set('fecha', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="consumo-hasta">Rige hasta *</Label>
              <Input id="consumo-hasta" type="date" min={form.fecha} value={form.consumo_hasta} onChange={e => set('consumo_hasta', e.target.value)} />
            </div>
          </div>
          {requerimientoProduccion && (
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg space-y-1.5">
              <p className="text-xs font-semibold text-purple-800"><Ic n="huevo" /> Requerimiento con postura</p>
              <p className="text-xs text-purple-600">
                Lo que necesita cada ave hoy: mantenimiento más lo que pide poner huevo
                {posturaFraccion > 0 ? ` (postura al ${fijo(posturaFraccion * 100, 0)}%)` : ''}.
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1">
                {requerimientoProduccion.map(n => (
                  <div key={n.label} className="flex items-center justify-between text-xs">
                    <span className="text-purple-700">{n.label}</span>
                    <span className="font-semibold text-purple-900">{fijo(n.total, 2)} g/ave</span>
                  </div>
                ))}
              </div>
              {avesActuales > 0 && (
                <p className="text-xs text-purple-500 pt-1">
                  Para las {avesActuales.toLocaleString('es-CO')} aves del galpón.
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : consumoExistente ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
