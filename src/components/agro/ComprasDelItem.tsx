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
import { normalizaCategoria, precioDeCompra, totalCompra } from '@/lib/inventario'
import { frasePrecios, pideContenidoLaCategoria, plata, precioPorBase, preciosPorProveedor, type ItemConContenido } from '@/lib/comparacionPrecios'

type Compra = { id: string; cantidad: number; fecha: string; costo_total: number | null; precio_unitario: number | null; proveedor: string | null }
type Edicion = { id: string; cantidad: string; fecha: string; precio: string; total: string; proveedor: string }

/**
 * CB-119: las compras de un ítem, para corregirlas. El stock y Finanzas se
 * ajustan solos (lo hace la base). Quien no ve dinero corrige cantidad y fecha.
 */
export default function ComprasDelItem({ itemId, unidad, onCambio, soloLectura, onNuevaCompra }: { itemId: string; unidad: string; onCambio: () => void; soloLectura?: boolean; onNuevaCompra?: () => void }) {
  const verDinero = useVerDinero()
  const hoy = hoyLocal()
  const [compras, setCompras] = useState<Compra[]>([])
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const [borrar, setBorrar] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  // CB-125: lo que trae cada envase y lo que dicen los otros proveedores del mismo producto
  const [contenido, setContenido] = useState<ItemConContenido | null>(null)
  const [frase, setFrase] = useState<string | null>(null)
  const [compara, setCompara] = useState(false)
  const [cargadas, setCargadas] = useState(false)

  const cargar = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('movimientos_inventario')
      .select('id, cantidad, fecha, costo_total, precio_unitario, proveedor').eq('inventario_id', itemId).eq('tipo', 'entrada').order('fecha', { ascending: false })
    setCompras((data ?? []) as Compra[])
    setCargadas(true)
    const { data: it } = await supabase.from('inventario')
      .select('finca_id, nombre, unidad_medida, es_vacuna, dosis_por_unidad, contenido_envase, contenido_unidad, categoria_id').eq('id', itemId).maybeSingle()
    const { data: cat } = it?.categoria_id ? await supabase.from('inventario_categorias').select('nombre').eq('id', it.categoria_id).maybeSingle() : { data: null }
    const pide = pideContenidoLaCategoria(cat?.nombre)
    setCompara(pide)
    const itc = it ? { ...it, requiereContenido: pide } : null
    setContenido(itc)
    if (it && itc) {
      const base = precioPorBase(itc, 1)?.base
      setFrase(frasePrecios(await preciosPorProveedor(supabase, it.finca_id, it.nombre, base)))
    }
  }, [itemId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar() }, [cargar])

  async function guardar() {
    if (!edicion) return
    const cantidad = Number(edicion.cantidad)
    if (!(cantidad > 0)) { toast.error('La cantidad debe ser mayor que 0'); return }
    if (edicion.fecha > hoy) { toast.error('La fecha de la compra no puede ser futura'); return }
    // CB-133: sin proveedor no se puede comparar; las compras viejas lo piden al corregirlas
    if (!edicion.proveedor.trim()) { toast.error('Escribe el proveedor para controlar el precio'); return }
    setGuardando(true)
    const { error } = await createClient().from('movimientos_inventario').update({
      cantidad, fecha: edicion.fecha, proveedor: edicion.proveedor.trim(),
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

  if (!cargadas) return <p className="text-xs text-gray-400">Cargando compras…</p>
  const num = (n: number) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 })
  // CB-125: precio por ml, g o dosis de cada compra con proveedor, y cuál es la más barata (solo si hay más de un proveedor)
  const porBase = new Map(compras.map(c => [c.id, contenido ? precioPorBase(contenido, c.precio_unitario) : null]))
  const conProveedor = compras.filter(c => c.proveedor?.trim() && porBase.get(c.id))
  const hayVarios = new Set(conProveedor.map(c => c.proveedor!.trim().toLowerCase())).size > 1
  const masBarata = hayVarios ? conProveedor.reduce((a, b) => (porBase.get(b.id)!.valor < porBase.get(a.id)!.valor ? b : a)) : null
  return (
    <div className="space-y-1.5 rounded-lg border border-gray-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-gray-900">Compras registradas</p>
        {onNuevaCompra && <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={onNuevaCompra}><Ic n="mas" /> Compra</Button>}
      </div>
      {compras.length === 0 && <p className="text-sm text-gray-500">Aún no hay compras.</p>}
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
              <label className="col-span-2 space-y-1 text-xs text-gray-600">Proveedor *
                <Input value={edicion.proveedor} placeholder="Ej: Agroveterinaria" onChange={e => setEdicion({ ...edicion, proveedor: e.target.value })} />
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
              {c.proveedor ? <span className="text-gray-500"> · {c.proveedor}</span> : <span className="text-amber-700"> · falta el proveedor</span>}
              {verDinero && porBase.get(c.id) && (
                <span className="block text-xs text-gray-500">
                  {plata(porBase.get(c.id)!.valor)} por {porBase.get(c.id)!.base}
                  {masBarata?.id === c.id && <span className="ml-1.5 rounded-full bg-green-100 px-1.5 py-0.5 font-medium text-green-800">Más barata</span>}
                </span>
              )}
            </span>
            {soloLectura ? null : borrar === c.id ? (
              <>
                <Button type="button" size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => eliminar(c.id)}>Confirmar</Button>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setBorrar(null)}>Cancelar</Button>
              </>
            ) : (
              <>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" aria-label="Corregir compra" title="Corregir"
                  onClick={() => setEdicion({ id: c.id, cantidad: String(Number(c.cantidad)), fecha: c.fecha, precio: c.precio_unitario ? String(Number(c.precio_unitario)) : '', total: c.costo_total ? String(Number(c.costo_total)) : '', proveedor: c.proveedor ?? '' })}>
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
      {/* CB-133: cuánto se ha comprado a cada proveedor (envases y contenido total) */}
      {(() => {
        const por = new Map<string, number>()
        for (const c of compras) { const k = c.proveedor?.trim(); if (k) por.set(k, (por.get(k) ?? 0) + Number(c.cantidad)) }
        if (!por.size) return null
        const cont = contenido && Number(contenido.contenido_envase) > 0 && contenido.contenido_unidad ? contenido : null
        return (
          <div className="text-xs text-gray-600">
            <p className="font-medium text-gray-700">Comprado a cada proveedor</p>
            {[...por.entries()].map(([prov, cant]) => (
              <p key={prov}>{prov}: {num(cant)} {unidad}{cont ? ` · ${num(cant * Number(cont.contenido_envase))} ${cont.contenido_unidad}` : ''}</p>
            ))}
          </div>
        )
      })()}
      {verDinero && frase && <p className="rounded-lg bg-blue-50 px-2 py-1.5 text-xs text-blue-900">{frase}</p>}
      {verDinero && contenido && !precioPorBase(contenido, 1) && (
        <p className="text-xs text-amber-700">Falta cuánto trae cada envase: ponlo arriba para comparar precios entre proveedores.</p>
      )}
    </div>
  )
}
