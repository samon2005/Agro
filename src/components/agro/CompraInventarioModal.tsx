'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Ic } from '@/components/ui/icon'
import { useVerDinero } from '@/components/agro/RolProvider'
import { hoyLocal } from '@/lib/fechas'
import { precioDeCompra, registrarCompra, totalCompra } from '@/lib/inventario'
import { avisoDeComparacion } from '@/lib/comparacionPrecios'

export type ItemCompra = { id: string; nombre: string; unidad_medida: string | null; precio_unitario: number | null; es_vacuna?: boolean; dosis_por_unidad?: number | null }
/** Una compra que quedó sin costo (la registró quien no ve dinero) */
export type CompraSinCosto = { id: string; cantidad: number; fecha: string }

/**
 * CB-111: una compra de un ítem del Inventario. Cantidad × precio por unidad = total
 * (se escribe uno y el otro sale solo) y el total entra a Finanzas → Costos en la
 * fecha de la compra. Quien no ve dinero registra solo la cantidad; el Administrador
 * completa el costo después con este mismo formulario.
 */
export default function CompraInventarioModal({ open, onClose, item, pendiente, onHecho }: {
  open: boolean
  onClose: () => void
  item: ItemCompra | null
  pendiente?: CompraSinCosto | null
  onHecho: () => void
}) {
  const verDinero = useVerDinero()
  const hoy = hoyLocal()
  const [cantidad, setCantidad] = useState('')
  const [precio, setPrecio] = useState('')
  const [total, setTotal] = useState('')
  const [fecha, setFecha] = useState(hoy)
  const [proveedor, setProveedor] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!open) return
    setCantidad(pendiente ? String(pendiente.cantidad) : '')
    setPrecio(item?.precio_unitario ? String(item.precio_unitario) : '')
    setTotal('')
    setFecha(pendiente?.fecha ?? hoy)
    setProveedor('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, pendiente?.id])

  if (!item) return null
  const cant = Number(cantidad) || 0
  const unidad = item.unidad_medida ?? ''

  function cambiaCantidad(v: string) {
    setCantidad(v)
    const n = Number(v) || 0
    if (precio) setTotal(String(totalCompra(n, Number(precio))))
    else if (total && n > 0) setPrecio(String(precioDeCompra(n, Number(total))))
  }
  function cambiaPrecio(v: string) {
    setPrecio(v)
    setTotal(v && cant > 0 ? String(totalCompra(cant, Number(v))) : '')
  }
  function cambiaTotal(v: string) {
    setTotal(v)
    if (v && cant > 0) setPrecio(String(precioDeCompra(cant, Number(v))))
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (!item) return
    if (!(cant > 0)) { toast.error('Escribe la cantidad que compraste'); return }
    if (fecha > hoy) { toast.error('La fecha de la compra no puede ser futura'); return }
    if (pendiente && !(Number(total) > 0)) { toast.error('Escribe el precio o el total'); return }
    // CB-133: el proveedor es obligatorio en cada compra (lo piden todos los perfiles)
    if (!pendiente && !proveedor.trim()) { toast.error('Escribe el proveedor para controlar el precio'); return }
    setGuardando(true)
    const supabase = createClient()
    const costo = verDinero && Number(total) > 0 ? Number(total) : null
    let error: string | null = null
    if (pendiente) {
      const { error: e1 } = await supabase.from('movimientos_inventario')
        .update({ costo_total: costo, precio_unitario: verDinero && precio ? Number(precio) : null }).eq('id', pendiente.id)
      error = e1?.message ?? null
    } else {
      const { data: u } = await supabase.auth.getUser()
      error = await registrarCompra(supabase, {
        inventarioId: item.id, cantidad: cant, fecha, precioUnitario: verDinero && precio ? Number(precio) : null,
        costoTotal: costo, proveedor: proveedor.trim() || null, usuarioId: u.user?.id ?? null,
      })
      // El último precio queda en el ítem para la próxima compra
      if (!error && verDinero && precio) await supabase.from('inventario').update({ precio_unitario: Number(precio) }).eq('id', item.id)
    }
    setGuardando(false)
    if (error) { toast.error('No se pudo guardar: ' + error); return }
    toast.success(pendiente ? 'Costo completado: ya cuenta en Finanzas' : costo ? 'Compra registrada: el costo entró a Finanzas' : 'Compra registrada: falta el costo')
    // CB-125: si el mismo producto ya se compró a otro proveedor, avisa cuál sale más barato (solo informa)
    if (!pendiente && verDinero && precio) {
      const aviso = await avisoDeComparacion(supabase, item.id, proveedor.trim() || null)
      if (aviso) toast.info(aviso, { duration: 15000 })
    }
    onHecho()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-900">
            <Ic n="caja" /> {pendiente ? 'Completar el costo' : 'Registrar compra'} · {item.nombre}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="compra-cantidad">Cantidad comprada{unidad ? ` (${unidad})` : ''} *</Label>
            <Input id="compra-cantidad" type="number" value={cantidad} onChange={e => cambiaCantidad(e.target.value)}
              placeholder="Ej: 100" disabled={!!pendiente} autoFocus />
          </div>
          {verDinero ? (
            <div className="space-y-1.5 rounded-lg bg-gray-50 p-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Precio por unidad</Label>
                  <CurrencyInput value={precio} onValueChange={cambiaPrecio} placeholder="Ej: 450" />
                </div>
                <div className="space-y-1.5">
                  <Label>Total</Label>
                  <CurrencyInput value={total} onValueChange={cambiaTotal} placeholder="Ej: 45.000" />
                </div>
              </div>
              {/* CB-130: la vacuna se compra por frasco y se aplica por dosis: cuánto cuesta cada una */}
              {item.es_vacuna && Number(item.dosis_por_unidad) > 0 && item.unidad_medida !== 'dosis' && Number(precio) > 0 && (
                <p className="rounded-md bg-purple-50 px-2 py-1.5 text-xs text-purple-900">
                  Precio por dosis: <b>$ {(Number(precio) / Number(item.dosis_por_unidad)).toLocaleString('es-CO', { maximumFractionDigits: 2 })}</b> (frasco de {Number(item.dosis_por_unidad).toLocaleString('es-CO')} dosis)
                </p>
              )}
              <p className="text-xs text-gray-500">
                {cant > 0 && Number(total) > 0
                  ? `${cant.toLocaleString('es-CO')} × $ ${Number(precio).toLocaleString('es-CO')} = $ ${Number(total).toLocaleString('es-CO')}. Entra a Finanzas → Costos en la fecha de la compra.`
                  : 'Escribe el precio de cada unidad o el total: el otro sale solo.'}
              </p>
            </div>
          ) : (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Registra solo la cantidad. El Administrador completa el costo después; mientras tanto sale «falta el costo».
            </p>
          )}
          {!pendiente && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="compra-fecha">Fecha de la compra</Label>
                <Input id="compra-fecha" type="date" value={fecha} max={hoy} onChange={e => setFecha(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compra-prov">Proveedor *</Label>
                <Input id="compra-prov" value={proveedor} onChange={e => setProveedor(e.target.value)} placeholder="Ej: Agroveterinaria" />
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="flex-1 bg-green-700 text-white hover:bg-green-800" disabled={guardando}>
              {guardando ? 'Guardando…' : pendiente ? 'Guardar el costo' : 'Registrar compra'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
