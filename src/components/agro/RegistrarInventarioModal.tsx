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
import { hoyLocal } from '@/lib/fechas'
import { normalizaCategoria, CATEGORIAS_FUERA_DE_INVENTARIO, CATEGORIAS_FIJAS, camposDeCategoria } from '@/lib/inventario'

const UNIDADES = ['kg', 'g', 'litros', 'ml', 'unidades', 'bultos', 'cajas', 'dosis', 'metros']
/** Opción del selector que lleva al formulario de Equipos (CB-25) */
const EQUIPOS = 'equipos'

type Categoria = { id: string; nombre: string; campos: string[] | null }

type Props = {
  open: boolean
  onClose: () => void
  fincaId: string
  /** Desde la pestaña de una categoría: ya viene elegida y el formulario empieza por el nombre (CB-109) */
  categoriaSugerida?: string
  /** Al elegir Equipos desde General: se va a la pestaña de Equipos */
  onIrAEquipos?: () => void
  onCreated: () => void
}

/**
 * Agregar un ítem al Inventario (CB-108 y CB-109). Primero la categoría y luego
 * el nombre; la categoría decide qué campos salen: stock mínimo, vencimiento y
 * fecha de compra (lib/inventario). Lo que no aplica no se pide ni avisa.
 */
export default function RegistrarInventarioModal({ open, onClose, fincaId, categoriaSugerida, onIrAEquipos, onCreated }: Props) {
  const verDinero = useVerDinero()
  const [loading, setLoading] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [categoriaId, setCategoriaId] = useState('')
  const [unidad, setUnidad] = useState('')
  const [precioUnitario, setPrecioUnitario] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const hoy = hoyLocal()

  useEffect(() => {
    if (!open) return
    formRef.current?.reset()
    setCategoriaId('')
    setUnidad('')
    setPrecioUnitario('')
    const supabase = createClient()
    supabase.from('inventario_categorias').select('id, nombre, campos').eq('finca_id', fincaId).order('nombre')
      .then(({ data }) => {
        // CB-24: el huevo y el alimento no van en Inventario
        const reales = ((data ?? []) as Categoria[]).filter(c => !CATEGORIAS_FUERA_DE_INVENTARIO.includes(normalizaCategoria(c.nombre)))
        // Las fijas primero, en su orden (aunque la finca aún no las tenga: se crean al guardar); luego las propias
        const fijas = CATEGORIAS_FIJAS.map(f => reales.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(f.nombre)
          || (f.nombre === 'Fármacos' && normalizaCategoria(c.nombre) === 'medicamentos'))
          ?? { id: `nueva:${f.nombre}`, nombre: f.nombre, campos: null })
        const propias = reales.filter(c => !fijas.some(f => f.id === c.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        const todas = [...fijas, ...propias]
        setCategorias(todas)
        if (categoriaSugerida) {
          const sug = todas.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(categoriaSugerida))
          if (sug) setCategoriaId(sug.id)
        }
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fincaId, categoriaSugerida])

  const categoria = categorias.find(c => c.id === categoriaId) ?? null
  const campos = categoria ? camposDeCategoria(categoria.nombre, categoria.campos) : null
  const fija = categoria ? CATEGORIAS_FIJAS.find(f => normalizaCategoria(f.nombre) === normalizaCategoria(categoria.nombre)) : null
  const desdeCategoria = !!categoriaSugerida && !!categoria

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!categoria || !campos) { toast.error('Elige la categoría'); return }
    const form = new FormData(e.currentTarget)
    const vence = campos.vencimiento !== 'no' ? (form.get('fecha_vencimiento') as string || null) : null
    const compra = campos.fecha_compra !== 'no' ? (form.get('fecha_compra') as string || null) : null
    if (campos.vencimiento === 'si' && !vence) { toast.error('Pon la fecha de vencimiento'); return }
    if (campos.fecha_compra === 'si' && !compra) { toast.error('Pon la fecha de compra'); return }
    if (compra && compra > hoy) { toast.error('La fecha de compra no puede ser futura'); return }
    setLoading(true)
    const supabase = createClient()

    // Una categoría fija que la finca aún no tenía: se crea ahora
    let catId = categoria.id
    if (catId.startsWith('nueva:')) {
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
      // Lo que no aplica queda vacío: así no avisa stock bajo ni vencimiento
      cantidad_minima: campos.stock_minimo !== 'no' ? Number(form.get('cantidad_minima') ?? 0) : 0,
      precio_unitario: precioUnitario ? Number(precioUnitario) : null,
      proveedor: form.get('proveedor') as string || null,
      fecha_vencimiento: vence,
      fecha_compra: compra,
    })

    if (error) {
      toast.error('Error al registrar: ' + error.message)
    } else {
      toast.success(`Ítem registrado en ${categoria.nombre}`)
      onCreated()
      onClose()
    }
    setLoading(false)
  }

  const etiqueta = (base: string, modo: string) => `${base}${modo === 'si' ? ' *' : ' (opcional)'}`

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-900">
            <span><Ic n="caja" /></span> Agregar al Inventario{desdeCategoria ? ` · ${categoria!.nombre}` : ''}
          </DialogTitle>
        </DialogHeader>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 mt-2">
          {!desdeCategoria && (
            <div className="space-y-1.5">
              <Label>1. Categoría *</Label>
              <Select
                onValueChange={(v: string | null) => {
                  if (v === EQUIPOS) { onClose(); onIrAEquipos?.(); return }
                  setCategoriaId(v ?? '')
                }}
                value={categoriaId}
                items={{ ...Object.fromEntries(categorias.map(c => [c.id, c.nombre])), [EQUIPOS]: 'Equipos' }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Elige la categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                  {onIrAEquipos && <SelectItem value={EQUIPOS}>Equipos</SelectItem>}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                {fija ? `Ej: ${fija.ejemplos}.` : categoria ? 'Categoría propia de la finca.' : 'La categoría decide qué datos se piden. Si no sabes dónde va, usa Insumos generales.'}
                {!categoria && onIrAEquipos && ' Equipos lleva a su propio formulario.'}
              </p>
            </div>
          )}

          {campos && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="nombre">{desdeCategoria ? 'Nombre del ítem *' : '2. Nombre del ítem *'}</Label>
                <Input id="nombre" name="nombre" placeholder={fija ? `Ej: ${fija.ejemplos.split(',')[0]}` : 'Ej: Cascarilla'} required autoFocus />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cantidad_actual">Cantidad actual *</Label>
                  <Input id="cantidad_actual" name="cantidad_actual" type="number" step="0.001" defaultValue="0" required />
                </div>
                <div className="space-y-1.5">
                  <Label>Unidad de medida</Label>
                  <Select onValueChange={(v: string | null) => setUnidad(v ?? '')} value={unidad}>
                    <SelectTrigger className="w-full">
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

              {(campos.stock_minimo !== 'no' || verDinero) && (
                <div className="grid grid-cols-2 gap-3">
                  {campos.stock_minimo !== 'no' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="cantidad_minima">Stock mínimo (avisa)</Label>
                      <Input id="cantidad_minima" name="cantidad_minima" type="number" step="0.001" defaultValue="0" />
                    </div>
                  )}
                  {verDinero && (
                    <div className="space-y-1.5">
                      <Label htmlFor="precio_unitario">Precio unitario</Label>
                      <CurrencyInput value={precioUnitario} onValueChange={setPrecioUnitario} placeholder="Ej: 15000" />
                    </div>
                  )}
                </div>
              )}

              {(campos.vencimiento !== 'no' || campos.fecha_compra !== 'no') && (
                <div className="grid grid-cols-2 gap-3">
                  {campos.vencimiento !== 'no' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fecha_vencimiento">{etiqueta('Vencimiento', campos.vencimiento)}</Label>
                      <Input id="fecha_vencimiento" name="fecha_vencimiento" type="date" required={campos.vencimiento === 'si'} />
                    </div>
                  )}
                  {campos.fecha_compra !== 'no' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fecha_compra">{etiqueta('Fecha de compra', campos.fecha_compra)}</Label>
                      <Input id="fecha_compra" name="fecha_compra" type="date" max={hoy} required={campos.fecha_compra === 'si'} />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="proveedor">Proveedor</Label>
                <Input id="proveedor" name="proveedor" placeholder="Ej: Agroveterinaria" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="descripcion">Descripción (opcional)</Label>
                <Textarea id="descripcion" name="descripcion" placeholder="Notas adicionales..." rows={2} />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 bg-green-700 hover:bg-green-800 text-white" disabled={loading || !campos}>
              {loading ? 'Guardando...' : 'Agregar al Inventario'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
