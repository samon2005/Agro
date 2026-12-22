'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { recalcularStockAlimentoAves } from '@/lib/inventario'
import { avisoDeAlimento } from '@/lib/comparacionPrecios'
import { useVerDinero } from '@/components/agro/RolProvider'
import CampoConMemoria, { nombreRecordado } from '@/components/agro/CampoConMemoria'

type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']
type Entrada = Database['public']['Tables']['entradas_alimento_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  /** El alimento llega a la finca, no a un galpón: de una entrada comen varios */
  loteId?: string | null
  fincaId: string
  tiposAlimento: TipoAlimento[]
  entradaExistente?: Entrada | null
  onCreated: () => void
}

/** El precio arranca con el del catálogo del alimento; solo se escribe a mano si se cambia. */
function precioDelCatalogo(tipos: TipoAlimento[], tipoId: string): string {
  const t = tipos.find(x => x.id === tipoId)
  return t?.precio_bulto != null ? String(t.precio_bulto) : ''
}

function defaultForm(e?: Entrada | null, tipos: TipoAlimento[] = []) {
  const tipoId = e?.tipo_alimento_id ?? (tipos.length === 1 ? tipos[0].id : '')
  return {
    tipo_alimento_id: tipoId,
    fecha: e?.fecha ?? hoyLocal(),
    cantidad_bultos: e ? String(e.cantidad_bultos) : '',
    precio_bulto: e?.precio_bulto != null ? String(e.precio_bulto) : precioDelCatalogo(tipos, tipoId),
    fecha_vencimiento: e?.fecha_vencimiento ?? '',
    proveedor: e?.proveedor ?? '',
    factura: e?.factura ?? '',
    observaciones: e?.observaciones ?? '',
  }
}

export default function RegistrarEntradaAlimentoModal({ open, onClose, loteId, fincaId, tiposAlimento, entradaExistente, onCreated }: Props) {
  const verDinero = useVerDinero()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(entradaExistente, tiposAlimento))
  // El precio viene del catálogo y queda bloqueado; "Cambiar" lo deja editar
  const [editandoPrecio, setEditandoPrecio] = useState(false)
  // CB-83 (reemplaza CB-80 y el predeterminado de CB-69): el campo sale vacío y
  // sugiere los proveedores de la finca, primero los usados hace menos.
  const [proveedores, setProveedores] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    setForm(defaultForm(entradaExistente, tiposAlimento)); setEditandoPrecio(false)
    Promise.all([
      dbGenerico(supabase).from('proveedores_finca').select('nombre').eq('finca_id', fincaId).order('nombre'),
      supabase.from('entradas_alimento_aves').select('proveedor').eq('finca_id', fincaId).not('proveedor', 'is', null)
        .order('fecha', { ascending: false }).order('created_at', { ascending: false }).limit(300),
    ]).then(([{ data: lista }, { data: usadas }]) => {
      const nombres = ((lista ?? []) as { nombre: string }[]).map(p => p.nombre)
      const orden: string[] = []
      for (const u of (usadas ?? []) as { proveedor: string | null }[]) {
        const nombre = u.proveedor ? nombreRecordado(u.proveedor, nombres) : ''
        if (nombre && nombres.includes(nombre) && !orden.includes(nombre)) orden.push(nombre)
      }
      const todos = [...orden, ...nombres.filter(x => !orden.includes(x))]
      setProveedores(todos)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entradaExistente])

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  const tipo = tiposAlimento.find(t => t.id === form.tipo_alimento_id) ?? null
  const bultos = Number(form.cantidad_bultos) || 0
  // Si no se escribe precio, se usa el del catálogo del alimento
  const precio = form.precio_bulto ? Number(form.precio_bulto) : (tipo?.precio_bulto ?? 0)
  const costoTotal = bultos * precio
  const kgTotales = bultos * (tipo?.peso_bulto_kg ?? 40)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.tipo_alimento_id) { toast.error('Selecciona el alimento'); return }
    if (bultos <= 0) { toast.error('Ingresa cuántos bultos entraron'); return }
    // CB-133: sin proveedor no se puede controlar el precio
    if (!form.proveedor.trim()) { toast.error('Escribe el proveedor para controlar el precio'); return }

    setLoading(true)
    // Escrito casi igual a uno recordado (mayúsculas, tildes, espacios): se guarda como el recordado
    const prov = nombreRecordado(form.proveedor, proveedores)
    const payload = {
      tipo_alimento_id: form.tipo_alimento_id,
      fecha: form.fecha,
      cantidad_bultos: bultos,
      precio_bulto: form.precio_bulto ? Number(form.precio_bulto) : null,
      fecha_vencimiento: form.fecha_vencimiento || null,
      proveedor: prov || null,
      factura: form.factura.trim() || null,
      observaciones: form.observaciones || null,
    }

    const { data: entrada, error } = entradaExistente
      ? await supabase.from('entradas_alimento_aves').update(payload).eq('id', entradaExistente.id).select().single()
      : await supabase.from('entradas_alimento_aves').insert({ ...payload, finca_id: fincaId, lote_id: loteId ?? null }).select().single()

    if (!error && entrada && !entradaExistente) {
      // Queda como costo del lote, igual que antes se hacía desde el catálogo
      if (costoTotal > 0) {
        await supabase.from('costos_lote_aves').insert({
          lote_id: loteId ?? null,
          finca_id: fincaId,
          fecha: form.fecha,
          categoria: 'alimento',
          descripcion: `Entrada de alimento: ${tipo?.nombre ?? ''} (${bultos} bultos)`,
          monto: costoTotal,
          proveedor: prov || null,
          entrada_alimento_id: entrada.id,
        })
      }

    }

    // CB-154: una entrada que no tenía costo y ahora lo tiene (la completa quien ve dinero) pasa a Finanzas
    if (!error && entrada && entradaExistente && verDinero && costoTotal > 0) {
      const { data: yaTiene } = await supabase.from('costos_lote_aves').select('id').eq('entrada_alimento_id', entrada.id).limit(1)
      if (!yaTiene?.length) {
        await supabase.from('costos_lote_aves').insert({
          lote_id: entrada.lote_id ?? null, finca_id: fincaId, fecha: form.fecha, categoria: 'alimento',
          descripcion: `Entrada de alimento: ${tipo?.nombre ?? ''} (${bultos} bultos)`, monto: costoTotal, proveedor: prov || null, entrada_alimento_id: entrada.id,
        })
        toast.success('Costo completado: ya cuenta en Finanzas')
      }
    }

    // El stock del alimento es una cuenta (entradas menos consumo): se rehace al
    // crear, editar o corregir una entrada, y de paso se anota el vencimiento.
    if (!error) {
      // Un proveedor nuevo queda recordado en la lista de la finca
      if (prov && !proveedores.includes(prov)) {
        await dbGenerico(supabase).from('proveedores_finca').insert({ finca_id: fincaId, nombre: prov })
      }
      await recalcularStockAlimentoAves(supabase, fincaId)
      await anotarVencimiento()
    }

    setLoading(false)
    if (error) { toast.error('Error al registrar la entrada'); return }
    toast.success(entradaExistente ? 'Entrada actualizada' : `${bultos} bultos agregados al inventario`)
    // CB-133: si el mismo alimento ya se compró a otro proveedor, avisa cuál sale más barato por kg (solo quien ve dinero)
    if (verDinero && !entradaExistente && precio > 0) {
      const aviso = await avisoDeAlimento(supabase, fincaId, form.tipo_alimento_id)
      if (aviso) toast.info(aviso, { duration: 15000 })
    }
    onCreated()
    onClose()
  }

  /**
   * En el inventario queda a la vista el vencimiento más próximo que todavía no
   * pasó: es el que hay que vigilar. El stock en sí lo calcula la base.
   */
  async function anotarVencimiento() {
    if (!tipo || !form.fecha_vencimiento) return
    const { data: item } = await supabase
      .from('inventario')
      .select('id, fecha_vencimiento')
      .eq('finca_id', fincaId)
      .eq('tipo_alimento_aves_id', tipo.id)
      .maybeSingle()
    if (!item) return

    const hoy = hoyLocal()
    const vigente = item.fecha_vencimiento && item.fecha_vencimiento >= hoy ? item.fecha_vencimiento : null
    const venceFinal = vigente && vigente < form.fecha_vencimiento ? vigente : form.fecha_vencimiento
    if (venceFinal === item.fecha_vencimiento) return
    await supabase.from('inventario').update({ fecha_vencimiento: venceFinal }).eq('id', item.id)
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{entradaExistente ? 'Editar Entrada' : 'Registrar Entrada de Alimento'}</DialogTitle>
          <p className="text-sm text-gray-500">Lo que entra al galpón. Suma al inventario y queda registrado como costo.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label>Alimento *</Label>
            <Select
              value={form.tipo_alimento_id}
              onValueChange={v => {
                // Al cambiar de alimento, el precio sigue al del catálogo (salvo que se esté editando)
                setForm(prev => ({
                  ...prev,
                  tipo_alimento_id: v ?? '',
                  precio_bulto: editandoPrecio ? prev.precio_bulto : precioDelCatalogo(tiposAlimento, v ?? ''),
                }))
              }}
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Cantidad (bultos) *</Label>
              <Input type="number" min="0" step="0.1" placeholder="Ej: 20" value={form.cantidad_bultos} onChange={e => set('cantidad_bultos', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Fecha de entrada</Label>
              <Input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} />
            </div>
            {verDinero && (
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Precio por bulto</Label>
                  {!editandoPrecio ? (
                    <button type="button" onClick={() => setEditandoPrecio(true)} className="text-xs font-medium text-green-700 hover:underline">
                      Cambiar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setEditandoPrecio(false); set('precio_bulto', precioDelCatalogo(tiposAlimento, form.tipo_alimento_id)) }}
                      className="text-xs text-gray-500 hover:underline"
                    >
                      Usar el del catálogo
                    </button>
                  )}
                </div>
                <CurrencyInput
                  placeholder="0"
                  value={form.precio_bulto}
                  onValueChange={v => set('precio_bulto', v)}
                  disabled={!editandoPrecio}
                />
                <p className="text-xs text-gray-400">
                  {editandoPrecio ? 'Precio de esta compra' : tipo?.precio_bulto ? 'Precio del catálogo del alimento' : 'El alimento no tiene precio: usa "Cambiar"'}
                </p>
              </div>
            )}
            <div className="space-y-1">
              <Label>Proveedor *</Label>
              <CampoConMemoria placeholder="Escribe o elige uno" value={form.proveedor} opciones={proveedores} recientes={3}
                onChange={v => set('proveedor', v)} />
            </div>
            <div className="space-y-1">
              <Label>Número de factura <span className="font-normal text-gray-400">(opcional)</span></Label>
              <Input placeholder="Ej: FE-1024, FE-1025" value={form.factura} onChange={e => set('factura', e.target.value)} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Vencimiento del lote <span className="font-normal text-gray-400">(opcional)</span></Label>
              <Input type="date" value={form.fecha_vencimiento} onChange={e => set('fecha_vencimiento', e.target.value)} />
              <p className="text-xs text-gray-400">La fecha que trae el bulto. Queda en el inventario para avisar antes de que se venza.</p>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas de la entrada..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>

          {bultos > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-0.5">
              <p className="text-xs text-amber-700">Entran {kgTotales.toLocaleString('es-CO')} kg ({bultos} bultos de {tipo?.peso_bulto_kg ?? 40} kg)</p>
              {verDinero && costoTotal > 0 && (
                <p className="text-sm font-semibold text-amber-800">
                  Se registra en Finanzas por {costoTotal.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading || tiposAlimento.length === 0} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : entradaExistente ? 'Guardar cambios' : 'Registrar entrada'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
