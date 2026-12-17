'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Ic } from '@/components/ui/icon'
import { useVerDinero } from '@/components/agro/RolProvider'
import { hoyLocal } from '@/lib/fechas'
import { precioDeCompra, totalCompra } from '@/lib/inventario'

type Compra = { id: string; cantidad: number; fecha: string; costo_total: number | null; precio_unitario: number | null }
type Edicion = { id: string; cantidad: string; fecha: string; precio: string; total: string }

/**
 * CB-119: las compras de un ítem, para corregirlas. El stock y Finanzas se
 * ajustan solos (lo hace la base). Quien no ve dinero corrige cantidad y fecha.
 */
export default function ComprasDelItem({ itemId, unidad, onCambio }: { itemId: string; unidad: string; onCambio: () => void }) {
  const verDinero = useVerDinero()
  const hoy = hoyLocal()
  const [compras, setCompras] = useState<Compra[]>([])
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const [borrar, setBorrar] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    const { data } = await createClient().from('movimientos_inventario')
      .select('id, cantidad, fecha, costo_total, precio_unitario').eq('inventario_id', itemId).eq('tipo', 'entrada').order('fecha', { ascending: false })
    setCompras((data ?? []) as Compra[])
  }, [itemId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar() }, [cargar])

  async function guardar() {
    if (!edicion) return
    const cantidad = Number(edicion.cantidad)
    if (!(cantidad > 0)) { toast.error('La cantidad debe ser mayor que 0'); return }
    if (edicion.fecha > hoy) { toast.error('La fecha de la compra no puede ser futura'); return }
    setGuardando(true)
    const { error } = await createClient().from('movimientos_inventario').update({
      cantidad, fecha: edicion.fecha,
      // Quien no ve dinero no toca los precios
      ...(verDinero ? { precio_unitario: edicion.precio ? Number(edicion.precio) : null, costo_total: Number(edicion.total) > 0 ? Number(edicion.total) : null } : {}),
    }).eq('id', edicion.id)
    setGuardando(false)
    if (error) { toast.error('No se pudo corregir la compra: ' + error.message); return }
    toast.success('Compra corregida')
    setEdicion(null)
    cargar()
    onCambio()
  }

  async function eliminar(id: string) {
    const { error } = await createClient().from('movimientos_inventario').delete().eq('id', id)
    if (error) { toast.error('No se pudo eliminar la compra'); return }
    toast.success('Compra eliminada')
    setBorrar(null)
    cargar()
    onCambio()
  }

  if (!compras.length) return null
  const num = (n: number) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 })
  return (
    <div className="space-y-1.5 rounded-lg border border-gray-200 p-3">
      <p className="text-sm font-medium text-gray-900">Compras registradas</p>
      <ul className="space-y-1.5">
        {compras.map(c => edicion?.id === c.id ? (
          <li key={c.id} className="space-y-2 rounded-lg bg-gray-50 p-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs text-gray-600">Cantidad
                <Input type="number" step="any" min="0" value={edicion.cantidad} onChange={e => {
                  const cantidad = e.target.value
                  setEdicion({ ...edicion, cantidad, total: edicion.precio ? String(totalCompra(Number(cantidad) || 0, Number(edicion.precio))) : edicion.total })
                }} />
              </label>
              <label className="space-y-1 text-xs text-gray-600">Fecha
                <Input type="date" max={hoy} value={edicion.fecha} onChange={e => setEdicion({ ...edicion, fecha: e.target.value })} />
              </label>
              {verDinero && (
                <>
                  <div className="space-y-1 text-xs text-gray-600">Precio por unidad
                    <CurrencyInput value={edicion.precio} onValueChange={precio => setEdicion({ ...edicion, precio, total: precio ? String(totalCompra(Number(edicion.cantidad) || 0, Number(precio))) : '' })} />
                  </div>
                  <div className="space-y-1 text-xs text-gray-600">Total
                    <CurrencyInput value={edicion.total} onValueChange={total => setEdicion({ ...edicion, total, precio: total && Number(edicion.cantidad) > 0 ? String(precioDeCompra(Number(edicion.cantidad), Number(total))) : edicion.precio })} />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-1">
              <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEdicion(null)}>Cancelar</Button>
              <Button type="button" size="sm" className="h-7 bg-green-700 text-xs text-white hover:bg-green-800" disabled={guardando} onClick={guardar}>Guardar compra</Button>
            </div>
          </li>
        ) : (
          <li key={c.id} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 tabular-nums">
              {new Date(c.fecha + 'T00:00:00').toLocaleDateString('es-CO')} · {num(c.cantidad)} {unidad}
              {verDinero && <span className="text-gray-500"> · {c.costo_total ? `$ ${num(c.costo_total)}` : 'falta el costo'}</span>}
            </span>
            {borrar === c.id ? (
              <>
                <Button type="button" size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => eliminar(c.id)}>Confirmar</Button>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setBorrar(null)}>Cancelar</Button>
              </>
            ) : (
              <>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" aria-label="Corregir compra" title="Corregir"
                  onClick={() => setEdicion({ id: c.id, cantidad: String(Number(c.cantidad)), fecha: c.fecha, precio: c.precio_unitario ? String(Number(c.precio_unitario)) : '', total: c.costo_total ? String(Number(c.costo_total)) : '' })}>
                  <Ic n="editar" />
                </Button>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-red-500" aria-label="Eliminar compra" title="Eliminar" onClick={() => setBorrar(c.id)}>
                  <Ic n="borrar" />
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
