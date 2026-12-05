'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CurrencyInput } from '@/components/ui/currency-input'
import { toast } from 'sonner'
import { Ic } from '@/components/ui/icon'
import { useVerDinero } from '@/components/agro/RolProvider'
import { normalizaCategoria, CATEGORIAS_FUERA_DE_INVENTARIO } from '@/lib/inventario'

const UNIDADES = ['kg', 'g', 'litros', 'ml', 'unidades', 'bultos', 'cajas', 'dosis', 'metros']

type Categoria = { id: string; nombre: string }

type Props = {
  open: boolean
  onClose: () => void
  fincaId: string
  categoriaSugerida?: string
  /** Categorías de siempre que salen aunque la finca aún no las haya creado */
  categoriasBase?: string[]
  onCreated: () => void
}

export default function RegistrarInventarioModal({ open, onClose, fincaId, categoriaSugerida, categoriasBase = [], onCreated }: Props) {
  const verDinero = useVerDinero()
  const [loading, setLoading] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [categoriaId, setCategoriaId] = useState('')
  const [unidad, setUnidad] = useState('')
  const [sinVencimiento, setSinVencimiento] = useState(false)
  const [precioUnitario, setPrecioUnitario] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (!open) return
    formRef.current?.reset()
    setCategoriaId('')
    setUnidad('')
    setSinVencimiento(false)
    setPrecioUnitario('')
    const supabase = createClient()
    supabase.from('inventario_categorias').select('*').eq('finca_id', fincaId).order('nombre')
      .then(({ data }) => {
        // CB-24: el huevo y el alimento no van en Inventario
        const reales = (data ?? []).filter(c => !CATEGORIAS_FUERA_DE_INVENTARIO.includes(normalizaCategoria(c.nombre)))
        // Las de siempre que falten salen igual; se crean al guardar el ítem
        const faltan = categoriasBase.filter(b => !reales.some(c => normalizaCategoria(c.nombre) === normalizaCategoria(b)))
        const todas = [...reales, ...faltan.map(b => ({ id: `nueva:${b}`, nombre: b }))].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        setCategorias(todas)
        if (categoriaSugerida) {
          const sug = todas.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(categoriaSugerida))
          if (sug) setCategoriaId(sug.id)
        }
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fincaId, categoriaSugerida])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const supabase = createClient()

    // Una categoría de siempre que la finca aún no tenía: se crea ahora
    let catId: string | null = categoriaId || null
    if (catId?.startsWith('nueva:')) {
      const { data: creada, error: errCat } = await supabase.from('inventario_categorias')
        .insert({ finca_id: fincaId, nombre: catId.slice(6) }).select('id').single()
      if (errCat || !creada) { toast.error('No se pudo crear la categoría'); setLoading(false); return }
      catId = creada.id
    }

    const { error } = await supabase.from('inventario').insert({
      finca_id: fincaId,
      categoria_id: catId,
      nombre: form.get('nombre') as string,
      descripcion: form.get('descripcion') as string || null,
      unidad_medida: unidad || null,
      cantidad_actual: Number(form.get('cantidad_actual') ?? 0),
      cantidad_minima: Number(form.get('cantidad_minima') ?? 0),
      precio_unitario: precioUnitario ? Number(precioUnitario) : null,
      proveedor: form.get('proveedor') as string || null,
      fecha_vencimiento: sinVencimiento ? null : (form.get('fecha_vencimiento') as string || null),
    })

    if (error) {
      toast.error('Error al registrar: ' + error.message)
    } else {
      toast.success('Ítem registrado en inventario')
      onCreated()
      onClose()
    }
    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-900">
            <span><Ic n="caja" /></span> Agregar al Inventario
          </DialogTitle>
        </DialogHeader>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="nombre">Nombre del Ítem *</Label>
            <Input id="nombre" name="nombre" placeholder="Ej: Ivermectina 1%" required />
          </div>

          <div className="space-y-1.5">
            <Label>Categoría</Label>
            <div className="flex gap-2">
              <Select
                onValueChange={(v: string | null) => setCategoriaId(v ?? '')}
                value={categoriaId}
                items={Object.fromEntries(categorias.map(c => [c.id, c.nombre]))}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Seleccionar categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-gray-500">Para una categoría nueva usa «Agregar categoría» arriba en Inventario.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cantidad_actual">Cantidad Actual *</Label>
              <Input id="cantidad_actual" name="cantidad_actual" type="number" step="0.001" defaultValue="0" required />
            </div>
            <div className="space-y-1.5">
              <Label>Unidad de Medida</Label>
              <Select onValueChange={(v: string | null) => setUnidad(v ?? '')} value={unidad}>
                <SelectTrigger>
                  <SelectValue placeholder="Unidad" />
                </SelectTrigger>
                <SelectContent>
                  {UNIDADES.map(u => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cantidad_minima">Stock Mínimo (alerta)</Label>
              <Input id="cantidad_minima" name="cantidad_minima" type="number" step="0.001" defaultValue="0" />
            </div>
            {verDinero && (
              <div className="space-y-1.5">
                <Label htmlFor="precio_unitario">Precio Unitario</Label>
                <CurrencyInput value={precioUnitario} onValueChange={setPrecioUnitario} placeholder="Ej: 15000" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="proveedor">Proveedor</Label>
              <Input id="proveedor" name="proveedor" placeholder="Ej: Agroveterinaria" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fecha_vencimiento">Fecha de Vencimiento</Label>
              <div className="flex gap-2">
                <Input id="fecha_vencimiento" name="fecha_vencimiento" type="date" disabled={sinVencimiento} className="flex-1" />
                <Button
                  type="button"
                  size="sm"
                  variant={sinVencimiento ? 'default' : 'outline'}
                  className={sinVencimiento ? 'bg-gray-700 hover:bg-gray-800 text-white text-xs shrink-0' : 'text-xs shrink-0'}
                  onClick={() => setSinVencimiento(v => !v)}
                >
                  No aplica
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="descripcion">Descripción (opcional)</Label>
            <Textarea id="descripcion" name="descripcion" placeholder="Notas adicionales..." rows={2} />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 bg-green-700 hover:bg-green-800 text-white" disabled={loading}>
              {loading ? 'Guardando...' : 'Agregar al Inventario'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
