'use client'

import { useState, useEffect } from 'react'
import { CATEGORIAS_ALIMENTO_AVES, nombreEtapa, cargarTiposDelPrograma, type CategoriaFase } from '@/lib/programaAlimento'
import { toast } from 'sonner'
import { avisarCambioRegistro } from '@/lib/registroFinca'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Database } from '@/types/database'
import { useVerDinero } from '@/components/agro/RolProvider'
import { pasarEntradasAFinanzas, sinPrecio } from '@/lib/precioAlimento'

type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  fincaId: string
  tipoExistente?: TipoAlimento | null
  onCreated: () => void
}

// Las mismas fases del programa de alimentación (y las clases de antes)
const TIPOS_CATEGORIA = CATEGORIAS_ALIMENTO_AVES

const CATEGORIA_LABEL: Record<string, string> = Object.fromEntries(TIPOS_CATEGORIA.map(t => [t.value, t.label]))

function defaultForm(tipo?: TipoAlimento | null) {
  return {
    // CB-127: el nombre completo (con la marca) se escribe en un solo campo
    nombre: tipo?.nombre ?? tipo?.marca ?? '',
    tipo_alimento_categoria: tipo?.tipo_alimento_categoria ?? '',
    proteina_bruta_pct: tipo?.proteina_bruta_pct != null ? String(tipo.proteina_bruta_pct) : '',
    grasa_pct: tipo?.grasa_pct != null ? String(tipo.grasa_pct) : '',
    calcio_pct: tipo?.calcio_pct != null ? String(tipo.calcio_pct) : '',
    fosforo_pct: tipo?.fosforo_pct != null ? String(tipo.fosforo_pct) : '',
    energia_metabolizable_kcal: tipo?.energia_metabolizable_kcal != null ? String(tipo.energia_metabolizable_kcal) : '',
    precio_bulto: tipo?.precio_bulto != null ? String(tipo.precio_bulto) : '',
    peso_bulto_kg: tipo?.peso_bulto_kg != null ? String(tipo.peso_bulto_kg) : '40',
  }
}

export default function CrearTipoAlimentoModal({ open, onClose, fincaId, tipoExistente, onCreated }: Props) {
  const verDinero = useVerDinero()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(() => defaultForm(tipoExistente))
  // CB-127: los tipos salen del programa de alimentación de la finca
  const [tiposPrograma, setTiposPrograma] = useState<CategoriaFase[]>([])
  const [avisoRepetido, setAvisoRepetido] = useState(false)

  useEffect(() => { if (open) { setForm(defaultForm(tipoExistente)); setAvisoRepetido(false) } }, [open, tipoExistente])
  useEffect(() => {
    if (!open) return
    let vigente = true
    cargarTiposDelPrograma(supabase, fincaId).then(t => { if (vigente) setTiposPrograma(t) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fincaId])
  // El tipo que ya tenía (por ejemplo «Levante» de antes) no se pierde al editar
  const opcionesTipo = [
    ...tiposPrograma.map(v => ({ value: v as string, label: nombreEtapa(v) })),
    ...(tipoExistente?.tipo_alimento_categoria && !tiposPrograma.includes(tipoExistente.tipo_alimento_categoria as CategoriaFase)
      ? [{ value: tipoExistente.tipo_alimento_categoria, label: CATEGORIA_LABEL[tipoExistente.tipo_alimento_categoria] ?? tipoExistente.tipo_alimento_categoria }] : []),
  ]

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  // Elegir el tipo NO rellena el nombre (CB-127)
  function setCategoria(value: string | null) {
    setForm(prev => ({ ...prev, tipo_alimento_categoria: value ?? '' }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nombre = form.nombre.trim()
    if (!nombre) { toast.error('Escribe el nombre completo del alimento'); return }
    // CB-154: el alimento no puede quedar sin precio. Quien no ve dinero lo deja sin precio y el aviso llega al Administrador y al Dueño
    if (verDinero && !(Number(form.precio_bulto) > 0)) { toast.error('Escribe el precio por bulto: el alimento no puede quedar sin precio'); return }
    if (form.energia_metabolizable_kcal.trim() !== '' && !(Number(form.energia_metabolizable_kcal) > 0)) { toast.error('La energía metabolizable va en kcal/kg, mayor que 0'); return }

    // CB-127: dos alimentos con el mismo nombre completo: avisa una vez y deja guardar si se confirma
    if (!avisoRepetido) {
      const { data: iguales } = await supabase.from('tipos_alimento_aves').select('id, nombre').eq('finca_id', fincaId)
      if ((iguales ?? []).some(t => t.id !== tipoExistente?.id && t.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
        setAvisoRepetido(true)
        toast.warning(`Ya hay un alimento llamado «${nombre}». Si es otro distinto, cambia el nombre; si quieres guardarlo igual, toca de nuevo el botón.`, { duration: 9000 })
        return
      }
    }
    setLoading(true)
    const payload = {
      nombre,
      marca: nombre,
      tipo_alimento_categoria: form.tipo_alimento_categoria || null,
      proteina_bruta_pct: form.proteina_bruta_pct ? Number(form.proteina_bruta_pct) : null,
      grasa_pct: form.grasa_pct ? Number(form.grasa_pct) : null,
      calcio_pct: form.calcio_pct ? Number(form.calcio_pct) : null,
      fosforo_pct: form.fosforo_pct ? Number(form.fosforo_pct) : null,
      energia_metabolizable_kcal: form.energia_metabolizable_kcal ? Number(form.energia_metabolizable_kcal) : null,
      precio_bulto: form.precio_bulto ? Number(form.precio_bulto) : null,
      peso_bulto_kg: form.peso_bulto_kg ? Number(form.peso_bulto_kg) : 40,
    }
    const { data: tipo, error } = tipoExistente
      ? await supabase.from('tipos_alimento_aves').update(payload).eq('id', tipoExistente.id).select().single()
      : await supabase.from('tipos_alimento_aves').insert({ ...payload, finca_id: fincaId }).select().single()


    setLoading(false)
    if (error) { toast.error(tipoExistente ? 'Error al actualizar el alimento' : 'Error al registrar el alimento'); return }
    const precioNuevo = Number(payload.precio_bulto ?? 0)
    if (verDinero && tipo && precioNuevo > 0 && (!tipoExistente || sinPrecio(tipoExistente))) {
      // CB-154: al completar el precio, sus entradas sin costo pasan a Finanzas
      const pasadas = await pasarEntradasAFinanzas(supabase, fincaId, tipo.id, nombre, precioNuevo)
      toast.success(`Precio completado: el costo ya cuenta en Finanzas${pasadas ? ` (${pasadas} entrada${pasadas === 1 ? '' : 's'})` : ''}`)
    } else if (!verDinero && sinPrecio(tipo ?? payload)) {
      toast.success(`Alimento "${form.nombre}" registrado: queda como «Falta el precio» y el Administrador o el Dueño recibirán el aviso`, { duration: 8000 })
    } else {
      toast.success(tipoExistente ? 'Alimento actualizado' : `Alimento "${form.nombre}" registrado`)
    }
    avisarCambioRegistro()
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tipoExistente ? 'Editar alimento' : 'Nuevo alimento'}</DialogTitle>
          <p className="text-sm text-gray-500">
            Composición nutricional según la ficha técnica del fabricante. Las entradas de bultos
            se registran en la pestaña Inventario.
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <Label>Nombre completo (con la marca) *</Label>
              <Input placeholder="Ej: Soya Postura Gallina Feliz" value={form.nombre} onChange={e => { set('nombre', e.target.value); setAvisoRepetido(false) }} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Tipo</Label>
              <Select
                value={form.tipo_alimento_categoria}
                onValueChange={setCategoria}
                items={Object.fromEntries(opcionesTipo.map(t => [t.value, t.label]))}
              >
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>
                  {opcionesTipo.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400">Son los tipos del programa de alimentación de la finca.</p>
            </div>
            <div className="space-y-1">
              <Label>Proteína bruta (%)</Label>
              <Input type="number" step="0.1" min="0" placeholder="Ej: 18" value={form.proteina_bruta_pct} onChange={e => set('proteina_bruta_pct', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Grasa (%)</Label>
              <Input type="number" step="0.1" min="0" placeholder="Ej: 3.5" value={form.grasa_pct} onChange={e => set('grasa_pct', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Calcio (%)</Label>
              <Input type="number" step="0.1" min="0" placeholder="Ej: 4.0" value={form.calcio_pct} onChange={e => set('calcio_pct', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Fósforo (%)</Label>
              <Input type="number" step="0.01" min="0" placeholder="Ej: 0.45" value={form.fosforo_pct} onChange={e => set('fosforo_pct', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Energía metabolizable (kcal/kg)</Label>
              <Input type="number" step="1" min="0" placeholder="Ej: 2750" value={form.energia_metabolizable_kcal} onChange={e => set('energia_metabolizable_kcal', e.target.value)} />
            </div>
            {verDinero && (
              <div className="space-y-1">
                <Label>Precio por bulto</Label>
                <CurrencyInput placeholder="0" value={form.precio_bulto} onValueChange={v => set('precio_bulto', v)} />
              </div>
            )}
            <div className="space-y-1">
              <Label>Peso del bulto (kg)</Label>
              <Input type="number" min="1" value={form.peso_bulto_kg} onChange={e => set('peso_bulto_kg', e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : tipoExistente ? 'Guardar cambios' : 'Registrar alimento'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
