'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import LaborEnFormulario from '@/components/agro/labores/BotonLabor'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import EncargadoSelect from '@/components/agro/EncargadoSelect'
import { useVerDinero } from '@/components/agro/RolProvider'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { agregarVacunaFinca, normalizarVacuna, useVacunasFinca } from '@/lib/vacunas'
import CampoGalpon, { type GalponElegible } from './CampoGalpon'
import { BotonMasVacuna, FormAgregarVacuna } from './AgregarVacuna'

type Vacunacion = Database['public']['Tables']['vacunaciones_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  loteId: string
  fincaId: string
  avesActuales?: number
  /** CB-161: desde Bioseguridad se elige aquí el galpón; loteId es el que ya viene elegido (o vacío) */
  galpones?: GalponElegible[]
  vacunacionExistente?: Vacunacion | null
  /** CB-81: quien define el esquema ve el + para agregar una vacuna a la lista; los demás usan "Otra" */
  puedeAgregar?: boolean
  /** CB-114: desde el ítem de la vacuna en el Inventario, ya viene elegida */
  vacunaInicial?: string
  onCreated: () => void
}

const VIAS = ['Agua de bebida', 'Ocular', 'Spray', 'Inyectable SC', 'Inyectable IM', 'Ala-web', 'Intranasal']

const UNIDAD_POR_VIA: Record<string, string> = {
  'Agua de bebida': 'mL / L de agua',
  'Ocular': 'gota / ave',
  'Spray': 'mL / ave',
  'Inyectable SC': 'mL / ave',
  'Inyectable IM': 'mL / ave',
  'Ala-web': 'punción / ave',
  'Intranasal': 'gota / ave',
}

/** CB-74: el nombre sale de la lista de vacunas de la finca, para que coincida con el esquema; "Otra" queda sin clasificar */
function defaultForm(vac?: Vacunacion | null, lista: string[] = [], inicial = '') {
  const esComun = vac ? lista.includes(vac.vacuna) : true
  const [dosisValor, dosisUnidad] = vac?.dosis ? splitDosis(vac.dosis) : ['', '']
  return {
    fecha_aplicacion: vac?.fecha_aplicacion ?? hoyLocal(),
    vacuna: vac ? (esComun ? vac.vacuna : 'Otra') : inicial,
    vacuna_otra: vac && !esComun ? vac.vacuna : '',
    lote_vacuna: vac?.lote_vacuna ?? '',
    via_administracion: vac?.via_administracion ?? '',
    dosis_valor: dosisValor,
    dosis_unidad: dosisUnidad,
    laboratorio: vac?.laboratorio ?? '',
    proveedor: vac?.proveedor ?? '',
    numero_aves: vac?.numero_aves != null ? String(vac.numero_aves) : '',
    costo: vac?.costo != null ? String(vac.costo) : '',
    proxima_dosis: vac?.proxima_dosis ?? '',
    sin_proxima: false,
    encargado: vac?.veterinario ?? '',
    observaciones: vac?.observaciones ?? '',
  }
}

function splitDosis(dosis: string): [string, string] {
  const match = dosis.match(/^(\S+)\s*(.*)$/)
  return match ? [match[1], match[2]] : ['', dosis]
}

export default function RegistrarVacunacionModal({ open, onClose, loteId: loteInicial, fincaId, avesActuales: avesDelGalpon, galpones, vacunacionExistente, puedeAgregar = false, vacunaInicial = '', onCreated }: Props) {
  const verDinero = useVerDinero()
  const [loteElegido, setLoteId] = useState(loteInicial)
  const loteId = galpones ? loteElegido : loteInicial
  const avesActuales = galpones ? galpones.find(g => g.id === loteId)?.aves_actuales : avesDelGalpon
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const { vacunas: listaFinca, guardada, cargando: cargandoLista } = useVacunasFinca(fincaId)
  const nombresLista = listaFinca.map(v => v.nombre)
  const [form, setForm] = useState(() => defaultForm(vacunacionExistente, nombresLista, vacunaInicial))
  const [agregando, setAgregando] = useState(false)
  // "Otra" sigue para quien no puede agregar a la lista, y para una vacuna vieja escrita a mano
  const conOtra = !puedeAgregar || form.vacuna === 'Otra'

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setForm(defaultForm(vacunacionExistente, nombresLista, vacunaInicial)); setAgregando(false) } }, [open, vacunacionExistente, cargandoLista, vacunaInicial])

  // CB-113 y CB-114: la vacuna del esquema es la misma del Inventario; al vacunar baja su stock
  const inventarioId = listaFinca.find(v => form.vacuna && form.vacuna !== 'Otra' && normalizarVacuna(v.nombre) === normalizarVacuna(form.vacuna))?.inventario_id ?? null
  const [itemStock, setItemStock] = useState<{ nombre: string; cantidad_actual: number; unidad_medida: string | null; dosis_por_unidad: number | null } | null>(null)
  useEffect(() => {
    if (!open || !inventarioId) { setItemStock(null); return }
    let vigente = true
    supabase.from('inventario').select('nombre, cantidad_actual, unidad_medida, dosis_por_unidad').eq('id', inventarioId).maybeSingle()
      .then(({ data }) => { if (vigente) setItemStock(data) })
    return () => { vigente = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, inventarioId])
  const avesAVacunar = Number(form.numero_aves) || avesActuales || 0
  const dosisPorUnidad = Number(itemStock?.dosis_por_unidad) || 1
  const unidadesQueBajan = avesAVacunar / dosisPorUnidad
  // Si estaba editando, lo que ya había bajado se devuelve antes: no cuenta contra el stock
  const yaDescontado = vacunacionExistente?.inventario_id === inventarioId && vacunacionExistente?.numero_aves ? vacunacionExistente.numero_aves / dosisPorUnidad : 0
  const noAlcanza = !!itemStock && unidadesQueBajan - yaDescontado > Number(itemStock.cantidad_actual) + 1e-9
  // CB-130: el stock también se ve en dosis, y si no alcanzan para las aves se dice cuántas faltan
  const dosisHay = itemStock ? Number(itemStock.cantidad_actual) * dosisPorUnidad : 0
  const faltanDosis = itemStock ? Math.ceil(avesAVacunar - yaDescontado * dosisPorUnidad - dosisHay) : 0

  async function agregarALista(nombre: string, semana: number | null): Promise<string | null> {
    const error = await agregarVacunaFinca(fincaId, { vacunas: listaFinca, guardada }, nombre, semana, false)
    if (error) return error
    setForm(prev => ({ ...prev, vacuna: nombre.trim(), vacuna_otra: '' }))
    setAgregando(false)
    toast.success(`${nombre.trim()} quedó en la lista de vacunas de la finca`)
    return null
  }

  function set(field: string, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? '' }))
  }

  function setSinProxima(checked: boolean) {
    setForm(prev => ({ ...prev, sin_proxima: checked, proxima_dosis: checked ? '' : prev.proxima_dosis }))
  }

  function setVia(via: string | null) {
    setForm(prev => ({ ...prev, via_administracion: via ?? '', dosis_unidad: (via && UNIDAD_POR_VIA[via]) ?? prev.dosis_unidad }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!loteId) { toast.error('Elige el galpón'); return }
    const vacunaFinal = form.vacuna === 'Otra' ? form.vacuna_otra : form.vacuna
    if (!vacunaFinal.trim()) { toast.error('Selecciona o escribe la vacuna'); return }

    setLoading(true)
    const dosis = [form.dosis_valor, form.dosis_unidad].filter(Boolean).join(' ') || null
    const payload = {
      fecha_aplicacion: form.fecha_aplicacion,
      vacuna: vacunaFinal.trim(),
      lote_vacuna: form.lote_vacuna || null,
      via_administracion: form.via_administracion || null,
      dosis,
      laboratorio: form.laboratorio || null,
      proveedor: form.proveedor || null,
      // Sin escribir cuántas, se cuentan todas las aves del galpón (así baja el stock)
      numero_aves: form.numero_aves ? Number(form.numero_aves) : (inventarioId && avesActuales ? avesActuales : null),
      // Si la vacuna sale del Inventario, su costo ya entró a Finanzas al comprarla: no se cuenta dos veces
      costo: !inventarioId && form.costo ? Number(form.costo) : null,
      inventario_id: inventarioId,
      proxima_dosis: form.proxima_dosis || null,
      veterinario: form.encargado || null,
      observaciones: form.observaciones || null,
    }
    const { data: vacunacion, error } = vacunacionExistente
      ? await supabase.from('vacunaciones_aves').update(payload).eq('id', vacunacionExistente.id).select().single()
      : await supabase.from('vacunaciones_aves').insert({ ...payload, lote_id: loteId, finca_id: fincaId }).select().single()

    if (!error && !vacunacionExistente && vacunacion && !inventarioId && form.costo && Number(form.costo) > 0) {
      await supabase.from('costos_lote_aves').insert({
        lote_id: loteId,
        finca_id: fincaId,
        fecha: form.fecha_aplicacion,
        categoria: 'sanitario',
        descripcion: `Vacuna: ${vacunaFinal.trim()}`,
        monto: Number(form.costo),
        vacunacion_id: vacunacion.id,
      })
    }

    setLoading(false)
    if (error) { toast.error(vacunacionExistente ? 'Error al actualizar vacunación' : 'Error al registrar vacunación'); return }
    toast.success(vacunacionExistente ? 'Vacunación actualizada' : 'Vacunación registrada')
    onCreated()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{vacunacionExistente ? 'Editar Vacunación' : 'Registrar Vacunación'}</DialogTitle>
        </DialogHeader>
        {/* CB-30: hora de inicio y de fin */}
        {open && !vacunacionExistente && loteId && <LaborEnFormulario key={loteId} fincaId={fincaId} loteId={loteId} labor="vacunacion" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          {galpones && <CampoGalpon galpones={galpones} value={loteId} onChange={setLoteId} />}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Fecha de aplicación</Label>
              <Input type="date" value={form.fecha_aplicacion} onChange={e => set('fecha_aplicacion', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Vacuna *</Label>
              <Select value={form.vacuna} onValueChange={v => set('vacuna', v)}>
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>{[...nombresLista, ...(conOtra ? ['Otra'] : [])].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {puedeAgregar && (
              <div className="col-span-2">
                {agregando
                  ? <FormAgregarVacuna conEsquema={false} onAgregar={agregarALista} onCancelar={() => setAgregando(false)} />
                  : <BotonMasVacuna onClick={() => setAgregando(true)} />}
              </div>
            )}
            {form.vacuna === 'Otra' && (
              <div className="col-span-2 space-y-1">
                <Label>Nombre de la vacuna *</Label>
                <Input placeholder="Nombre de la vacuna" value={form.vacuna_otra} onChange={e => set('vacuna_otra', e.target.value)} />
              </div>
            )}
            <div className="space-y-1">
              <Label>Lote de la vacuna</Label>
              <Input placeholder="Número de lote" value={form.lote_vacuna} onChange={e => set('lote_vacuna', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Vía de administración</Label>
              <Select value={form.via_administracion} onValueChange={setVia}>
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>{VIAS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Dosis</Label>
              <div className="flex gap-1.5">
                <Input type="number" min="0" step="0.01" className="w-20" placeholder="1" value={form.dosis_valor} onChange={e => set('dosis_valor', e.target.value)} />
                <Input placeholder="Unidad (dosis/ave...)" value={form.dosis_unidad} onChange={e => set('dosis_unidad', e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Laboratorio</Label>
              <Input placeholder="Fabricante" value={form.laboratorio} onChange={e => set('laboratorio', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Proveedor</Label>
              <Input placeholder="¿Dónde se compró?" value={form.proveedor} onChange={e => set('proveedor', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>N° aves vacunadas</Label>
              <Input type="number" min="0" placeholder={avesActuales != null ? String(avesActuales) : undefined} value={form.numero_aves} onChange={e => set('numero_aves', e.target.value)} />
            </div>
            {verDinero && !inventarioId && (
              <div className="space-y-1">
                <Label>Costo</Label>
                <CurrencyInput placeholder="0" value={form.costo} onValueChange={v => set('costo', v)} />
              </div>
            )}
            {form.vacuna && form.vacuna !== 'Otra' && (
              <div className="col-span-2">
                {itemStock ? (
                  <p className={`rounded-lg p-2.5 text-xs ${noAlcanza ? 'bg-amber-50 text-amber-800' : 'bg-purple-50 text-purple-900'}`}>
                    Sale del Inventario: <b>{itemStock.nombre}</b> (hay {Number(itemStock.cantidad_actual).toLocaleString('es-CO', { maximumFractionDigits: 3 })} {itemStock.unidad_medida ?? ''}{dosisPorUnidad > 1 ? ` · ${dosisHay.toLocaleString('es-CO', { maximumFractionDigits: 0 })} dosis` : ''}).
                    {' '}Al registrar bajan {unidadesQueBajan.toLocaleString('es-CO', { maximumFractionDigits: 3 })} {itemStock.unidad_medida ?? ''} ({avesAVacunar.toLocaleString('es-CO')} aves, {dosisPorUnidad.toLocaleString('es-CO')} {dosisPorUnidad === 1 ? 'dosis' : 'dosis'} por unidad).
                    {noAlcanza && ` Faltan ${Math.max(faltanDosis, 1).toLocaleString('es-CO')} dosis para vacunar las ${avesAVacunar.toLocaleString('es-CO')} aves. Se registra igual y el stock queda en negativo; revisa el Inventario.`}
                  </p>
                ) : (
                  <p className="rounded-lg bg-gray-50 p-2.5 text-xs text-gray-500">Esta vacuna no está en el Inventario: no se descuenta stock. Agrégala en Inventario → Fármacos con «Es una vacuna» para que baje sola.</p>
                )}
              </div>
            )}
            <div className="space-y-1">
              <Label>Próxima vacunación</Label>
              <Input type="date" disabled={form.sin_proxima} value={form.proxima_dosis} onChange={e => set('proxima_dosis', e.target.value)} />
              <label className="flex items-center gap-1.5 text-xs text-gray-500 pt-0.5 cursor-pointer">
                <input type="checkbox" checked={form.sin_proxima} onChange={e => setSinProxima(e.target.checked)} className="h-3.5 w-3.5 rounded border-gray-300 text-green-600" />
                No hay próxima vacunación programada
              </label>
            </div>
            <div className="space-y-1">
              <Label>Encargado</Label>
              <EncargadoSelect fincaId={fincaId} value={form.encargado} onChange={v => set('encargado', v)} incluirVeterinarios />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observaciones</Label>
              <Input placeholder="Notas adicionales..." value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
              {loading ? 'Guardando...' : vacunacionExistente ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
