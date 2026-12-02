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
import { sincronizarPieDeCria } from '@/lib/cerdos'
import { useConfigCerdos } from '@/lib/useConfigCerdos'
import { actualizarEstadoCerda, finCuarentena } from '@/lib/estadoCerda'
import { cn } from '@/lib/utils'
import { nombrePuestos, type NaveRef } from '@/lib/instalaciones'
import { gruposDeFinca } from '@/lib/serviciosCerdas'

type LoteCerdos = Database['public']['Tables']['lotes_cerdos']['Row']
type Reproductora = Database['public']['Tables']['reproductoras_cerdos']['Row']

interface Props {
  open: boolean
  onClose: () => void
  lote: LoteCerdos
  /** La nave en la que se registra la cerda */
  naveId: string
  /** Las naves de cría de la granja: la cerda se puede pasar de una a otra */
  naves: NaveRef[]
  reproductoraExistente?: Reproductora | null
  onCreated: () => void
}

const LINEAS = ['Landrace', 'Yorkshire (Large White)', 'Duroc', 'Pietrain', 'Hampshire', 'PIC', 'Topigs', 'Otra']

function defaultForm(lote: LoteCerdos, naveId: string, r?: Reproductora | null) {
  return {
    ubicacion_id: r?.ubicacion_id ?? naveId,
    puesto: r?.puesto != null ? String(r.puesto) : '',
    codigo: r?.codigo ?? '',
    nombre: r?.nombre ?? '',
    tipo_identificacion: r?.tipo_identificacion ?? 'arete',
    linea_genetica: r?.linea_genetica ?? lote.linea_genetica ?? '',
    fecha_nacimiento: r?.fecha_nacimiento ?? '',
    fecha_ingreso: r?.fecha_ingreso ?? hoyLocal(),
    partos_previos: r ? String(r.partos_previos) : '0',
    origen: r?.origen ?? '',
    descartada: r?.estado === 'descartada',
    cuarentena: r ? r.cuarentena_hasta != null : false,
    // Días de cuarentena de esta cerda: los de la granja, o los que ya tenía
    dias_cuarentena: r?.cuarentena_hasta && r.fecha_ingreso
      ? String(Math.round((new Date(r.cuarentena_hasta + 'T00:00:00').getTime() - new Date(r.fecha_ingreso + 'T00:00:00').getTime()) / 86400000) + 1)
      : '',
    peso_kg: r?.peso_kg != null ? String(r.peso_kg) : '',
    observaciones: r?.observaciones ?? '',
    grupo_sincronizado: r?.grupo_sincronizado ?? '',
  }
}

export default function RegistrarReproductoraModal({ open, onClose, lote, naveId, naves, reproductoraExistente, onCreated }: Props) {
  const supabase = createClient()
  const cfg = useConfigCerdos()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(lote, naveId, reproductoraExistente))

  useEffect(() => { if (open) setForm(defaultForm(lote, naveId, reproductoraExistente)) }, [open, lote, naveId, reproductoraExistente])
  // Los grupos ya usados en la finca, para no escribirlos distinto (CB-02)
  const [grupos, setGrupos] = useState<string[]>([])
  useEffect(() => {
    if (!open) return
    let vigente = true
    gruposDeFinca(supabase, lote.finca_id).then(g => { if (vigente) setGrupos(g) })
    return () => { vigente = false }
  }, [open, lote.finca_id, supabase])

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  // La cuarentena se cuenta desde el ingreso con los días de la granja; si ya
  // tenía una, se conserva su fecha mientras no cambie el ingreso
  // Los días se pueden cambiar para cada cerda (José, 23 nov 2026); sin escribirlos, los de la granja
  const diasCuarentena = form.dias_cuarentena.trim() !== '' ? Number(form.dias_cuarentena) : cfg.reemplazo.diasCuarentena
  const cuarentenaHasta = form.cuarentena && Number.isInteger(diasCuarentena) && diasCuarentena >= 1
    ? finCuarentena(form.fecha_ingreso || hoyLocal(), cfg, diasCuarentena)
    : null

  const naveElegida = naves.find(n => n.id === form.ubicacion_id) ?? null
  const puestosNave = nombrePuestos(naveElegida?.uso) ? naveElegida?.puestos ?? null : null
  // "jaula" o "paridera", para los mensajes
  const nombrePuesto = nombrePuestos(naveElegida?.uso)?.replace(/s$/, '') ?? 'puesto'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.codigo.trim()) { toast.error('El número de la marca de la cerda es obligatorio'); return }
    if (form.cuarentena && !(Number.isInteger(diasCuarentena) && diasCuarentena >= 1 && diasCuarentena <= 120)) { toast.error('Los días de cuarentena van de 1 a 120'); return }

    if (!form.ubicacion_id) { toast.error('Elige la nave de la cerda'); return }
    const nave = naves.find(n => n.id === form.ubicacion_id)
    const puesto = nave?.puestos && form.puesto.trim() ? Number(form.puesto) : null
    if (puesto != null && (!Number.isInteger(puesto) || puesto < 1 || puesto > (nave?.puestos ?? 0))) {
      toast.error(`La ${nombrePuesto} va del 1 al ${nave?.puestos}`); return
    }

    setLoading(true)
    // Dos cerdas no pueden estar en el mismo puesto de la misma nave
    if (puesto != null) {
      let q = supabase.from('reproductoras_cerdos').select('codigo')
        .eq('ubicacion_id', form.ubicacion_id).eq('puesto', puesto).neq('estado', 'descartada')
      if (reproductoraExistente) q = q.neq('id', reproductoraExistente.id)
      const { data: ocupada } = await q.limit(1)
      if (ocupada && ocupada.length > 0) {
        setLoading(false)
        toast.error(`La ${nombrePuesto} ${puesto} de ${nave?.nombre} ya la tiene la cerda ${ocupada[0].codigo}`)
        return
      }
    }
    const payload = {
      ubicacion_id: form.ubicacion_id,
      puesto,
      codigo: form.codigo.trim(),
      nombre: form.nombre || null,
      // El código de la cerda es el número de su marca (arete, muesca, tatuaje o chip): un solo dato (José)
      tipo_identificacion: form.tipo_identificacion,
      identificacion: form.codigo.trim(),
      linea_genetica: form.linea_genetica || null,
      fecha_nacimiento: form.fecha_nacimiento || null,
      fecha_ingreso: form.fecha_ingreso,
      partos_previos: Math.max(0, Math.floor(Number(form.partos_previos) || 0)),
      origen: form.origen || null,
      cuarentena_hasta: cuarentenaHasta,
      // El estado sale de su historia (lib/estadoCerda); aquí solo se marca o
      // se quita el descarte, y abajo se recalcula
      estado: form.descartada ? 'descartada' : 'vacia',
      peso_kg: form.peso_kg ? Number(form.peso_kg) : null,
      observaciones: form.observaciones || null,
      grupo_sincronizado: form.grupo_sincronizado.trim() || null,
    }
    const { data: guardada, error } = reproductoraExistente
      ? await supabase.from('reproductoras_cerdos').update(payload).eq('id', reproductoraExistente.id).select('id').single()
      : await supabase.from('reproductoras_cerdos').insert({ ...payload, lote_id: lote.id, finca_id: lote.finca_id }).select('id').single()

    if (!error && guardada) {
      // Si al editarla se cambió de nave, el paso queda en su historia de traslados
      if (reproductoraExistente && reproductoraExistente.ubicacion_id !== form.ubicacion_id) {
        await supabase.from('traslados_cerdas').insert({
          finca_id: lote.finca_id, reproductora_id: guardada.id, desde_id: reproductoraExistente.ubicacion_id, hacia_id: form.ubicacion_id,
          desde_puesto: reproductoraExistente.puesto, hacia_puesto: puesto, motivo: 'otro',
        })
      }
      await actualizarEstadoCerda(supabase, guardada.id, cfg)
      await sincronizarPieDeCria(supabase, lote.id)
    }
    setLoading(false)
    if (error) {
      toast.error(error.code === '23505' ? 'Ya hay una hembra con ese código en el pie de cría' : 'Error al guardar la hembra')
      return
    }
    toast.success(reproductoraExistente ? 'Hembra actualizada' : 'Hembra registrada')
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{reproductoraExistente ? 'Editar Hembra' : 'Registrar Hembra Reproductora'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className={cn('space-y-1', !puestosNave && 'col-span-2')}>
              <Label>Nave</Label>
              <Select
                value={form.ubicacion_id}
                onValueChange={v => { set('ubicacion_id', v); set('puesto', '') }}
                items={Object.fromEntries(naves.map(n => [n.id, n.nombre]))}
                disabled={naves.length < 2}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{naves.map(n => <SelectItem key={n.id} value={n.id}>{n.nombre}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {puestosNave && (
              <div className="space-y-1">
                <Label className="capitalize">{nombrePuestos(naveElegida?.uso)?.replace(/s$/, '') ?? 'Puesto'} n.º</Label>
                <Input inputMode="numeric" placeholder={`1 a ${puestosNave}`} value={form.puesto} onChange={e => set('puesto', e.target.value)} />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Marca con la que se identifica</Label>
              <Select
                value={form.tipo_identificacion}
                onValueChange={v => set('tipo_identificacion', v)}
                items={{ arete: 'Arete', tatuaje: 'Tatuaje', muesca: 'Muesca', chip: 'Chip' }}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="arete">Arete</SelectItem>
                  <SelectItem value="tatuaje">Tatuaje</SelectItem>
                  <SelectItem value="muesca">Muesca</SelectItem>
                  <SelectItem value="chip">Chip</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Número de la marca *</Label>
              <Input placeholder="Ej: 042" value={form.codigo} onChange={e => set('codigo', e.target.value)} />
              <p className="text-xs text-gray-400">Es el código de la cerda en toda la app</p>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Nombre</Label>
              <Input placeholder="Opcional" value={form.nombre} onChange={e => set('nombre', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Línea genética</Label>
              <Select value={form.linea_genetica} onValueChange={v => set('linea_genetica', v)}>
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>{LINEAS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Fecha de nacimiento</Label>
              <Input type="date" value={form.fecha_nacimiento} onChange={e => set('fecha_nacimiento', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Fecha de ingreso al lote</Label>
              <Input type="date" value={form.fecha_ingreso} onChange={e => set('fecha_ingreso', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Origen</Label>
              <select value={form.origen} onChange={e => set('origen', e.target.value)} className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                <option value="">Sin anotar</option>
                <option value="comprada">Comprada</option>
                <option value="propia">Propia (se dejó de la granja)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Partos antes de llegar</Label>
              <Input type="number" min="0" value={form.partos_previos} onChange={e => set('partos_previos', e.target.value)} />
              <p className="text-xs text-gray-400">Los que tuvo en otra granja. Los de aquí se suman solos</p>
            </div>
            <div className="space-y-1">
              <Label>Peso (kg)</Label>
              <Input type="number" min="0" step="0.1" placeholder="Ej: 180" value={form.peso_kg} onChange={e => set('peso_kg', e.target.value)} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Grupo sincronizado</Label>
              <Input list="grupos-cerda" placeholder="Opcional. Ej: Grupo 12 (nov)" value={form.grupo_sincronizado} onChange={e => set('grupo_sincronizado', e.target.value)} />
              <datalist id="grupos-cerda">{grupos.map(g => <option key={g} value={g} />)}</datalist>
              <p className="text-xs text-gray-400">Se llena solo al servirla y queda el de su último servicio</p>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas de la hembra..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>
          <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-green-700" checked={form.cuarentena}
              onChange={e => setForm(prev => ({ ...prev, cuarentena: e.target.checked }))} />
            <span>
              <span className="font-medium text-gray-800">Entra a cuarentena</span>
              <span className="block text-xs text-gray-500">
                Para la primeriza que llega a la finca: {diasCuarentena} días desde el ingreso
                {cuarentenaHasta && `, hasta el ${new Date(cuarentenaHasta + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}`}.
              </span>
              {form.cuarentena && (
                <span className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                  Días de cuarentena
                  <Input type="number" min="1" max="120" className="h-8 w-20" placeholder={String(cfg.reemplazo.diasCuarentena)}
                    value={form.dias_cuarentena} onChange={e => set('dias_cuarentena', e.target.value)} />
                  <span className="text-gray-400">Los de la granja: {cfg.reemplazo.diasCuarentena} (en Parámetros)</span>
                </span>
              )}
            </span>
          </label>
          {reproductoraExistente && (
            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-4 accent-red-600" checked={form.descartada}
                onChange={e => setForm(prev => ({ ...prev, descartada: e.target.checked }))} />
              <span>
                <span className="font-medium text-gray-800">Descartada</span>
                <span className="block text-xs text-gray-500">Sale del pie de cría pero conserva su historia.</span>
              </span>
            </label>
          )}
          {!reproductoraExistente && (
            <p className="text-xs text-gray-500">
              El estado sale solo de su historia. Si ya llega servida o preñada, registra después su último servicio con la fecha real.
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-pink-600 hover:bg-pink-700 text-white">
              {loading ? 'Guardando...' : reproductoraExistente ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
