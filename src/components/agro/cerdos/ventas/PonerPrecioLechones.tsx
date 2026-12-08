'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { CurrencyInput } from '@/components/ui/currency-input'
import { cop } from '@/lib/huevos'

/**
 * El precio de una camada vendida al destete por alguien que no ve la plata
 * (CB-27): la venta quedó sin precio y aquí lo pone el Administrador.
 */
export default function PonerPrecioLechones({ venta, onGuardado }: { venta: { id: string; cantidad: number }; onGuardado: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [precio, setPrecio] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    if (!(Number(precio) > 0)) { toast.error('Indica el precio por lechón'); return }
    setGuardando(true)
    const { data, error } = await createClient().from('ventas_cerdos').update({ precio_animal: Number(precio) }).eq('id', venta.id).select('id')
    setGuardando(false)
    if (error || !data?.length) { toast.error('No se pudo guardar el precio'); return }
    toast.success(`Precio guardado: ${venta.cantidad} lechones por ${cop(venta.cantidad * Number(precio))}`)
    onGuardado()
  }

  if (!abierto) return <Button size="sm" variant="outline" className="mt-1 h-7 px-2 text-xs" onClick={() => setAbierto(true)}>Poner precio</Button>
  return (
    <div className="mt-1 flex items-center gap-1">
      <div className="w-28"><CurrencyInput placeholder="Por lechón" value={precio} onValueChange={setPrecio} /></div>
      <Button size="sm" className="h-7 px-2 text-xs" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
    </div>
  )
}
