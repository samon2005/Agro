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
import { dbGenerico } from '@/lib/especiesConfig'
import { normalizaCategoria, CATEGORIAS_FUERA_DE_INVENTARIO, CATEGORIAS_FIJAS, camposDeCategoria, totalCompra, precioDeCompra, registrarCompra, enlazarVacunaConEsquema, TIPOS_FARMACO, tipoFarmaco } from '@/lib/inventario'
import { avisoDeComparacion, necesitaContenido, UNIDADES_CONTENIDO } from '@/lib/comparacionPrecios'
import { useVacunasFinca, normalizarVacuna } from '@/lib/vacunas'

const UNIDADES = ['kg', 'g', 'litros', 'ml', 'unidades', 'bultos', 'cajas', 'frascos', 'tarros', 'galones', 'dosis', 'sobres', 'metros']
/** Opción del selector que lleva al formulario de Equipos (CB-25) */
const EQUIPOS = 'equipos'

type Categoria = { id: string; nombre: string; campos: string[] | null }

/** CB-119: el ítem que se está editando */
export type ItemEditable = {
  id: string
  categoria_id: string | null
  nombre: string
  descripcion: string | null
  unidad_medida: string | null
  cantidad_minima: number
  precio_unitario: number | null
  proveedor: string | null
  fecha_vencimiento: string | null
  fecha_compra: string | null
  es_vacuna: boolean
  dosis_por_unidad: number | null
  presentacion: string | null
  tipo_farmaco: string | null
  mecanismo: string | null
  contenido_envase: number | null
  contenido_unidad: string | null
}

type Props = {
  open: boolean
  onClose: () => void
  fincaId: string
  /** Desde la pestaña de una categoría: ya viene elegida y el formulario empieza por el nombre (CB-109) */
  categoriaSugerida?: string
  /** Al elegir Equipos desde General: se va a la pestaña de Equipos */
  onIrAEquipos?: () => void
  /** CB-119: con un ítem, el mismo formulario sirve para editarlo */
  item?: ItemEditable | null
  onCreated: () => void
}

/**
 * Agregar un ítem al Inventario (CB-108 y CB-109). Primero la categoría y luego
 * el nombre; la categoría decide qué campos salen: stock mínimo, vencimiento y
 * fecha de compra (lib/inventario). Lo que no aplica no se pide ni avisa.
 */
export default function RegistrarInventarioModal({ open, onClose, fincaId, categoriaSugerida, onIrAEquipos, item, onCreated }: Props) {
  const verDinero = useVerDinero()
  const [loading, setLoading] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [categoriaId, setCategoriaId] = useState('')
  const [unidad, setUnidad] = useState('')
  const [precioUnitario, setPrecioUnitario] = useState('')
  // CB-110 y CB-111: cantidad, precio y total se calculan entre sí; todo con punto de miles
  const [cantidad, setCantidad] = useState('')
  const [minima, setMinima] = useState('')
  const [total, setTotal] = useState('')
  const [tipo, setTipo] = useState('')
  const [dosisPorUnidad, setDosisPorUnidad] = useState('')
  // CB-125: cuánto trae cada envase, como número y unidad
  const [contenido, setContenido] = useState('')
  const [contenidoUnidad, setContenidoUnidad] = useState('ml')
  // CB-124: el nombre se controla para sugerir las vacunas de la finca
  const [nombreItem, setNombreItem] = useState('')
  const [sugAbierta, setSugAbierta] = useState(false)
  const { vacunas: vacunasFinca } = useVacunasFinca(open ? fincaId : null)
  const formRef = useRef<HTMLFormElement>(null)
  const hoy = hoyLocal()

  useEffect(() => {
    if (!open) return
    formRef.current?.reset()
    setCategoriaId(item?.categoria_id ?? '')
    setUnidad(item?.unidad_medida ?? '')
    setPrecioUnitario('')
    setCantidad('')
    setMinima(item?.cantidad_minima ? String(Number(item.cantidad_minima)) : '')
    setTotal('')
    setTipo(item?.tipo_farmaco ?? (item?.es_vacuna ? 'vacuna' : ''))
    setDosisPorUnidad(item?.dosis_por_unidad ? String(Number(item.dosis_por_unidad)) : '')
    setContenido(item?.contenido_envase ? String(Number(item.contenido_envase)) : '')
    setContenidoUnidad(item?.contenido_unidad ?? 'ml')
    setNombreItem(item?.nombre ?? '')
    setSugAbierta(false)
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
        if (categoriaSugerida && !item) {
          const sug = todas.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(categoriaSugerida))
          if (sug) setCategoriaId(sug.id)
        }
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fincaId, categoriaSugerida, item?.id])

  const categoria = categorias.find(c => c.id === categoriaId) ?? null
  const campos = categoria ? camposDeCategoria(categoria.nombre, categoria.campos) : null
  const fija = categoria ? CATEGORIAS_FIJAS.find(f => normalizaCategoria(f.nombre) === normalizaCategoria(categoria.nombre)) : null
  const desdeCategoria = !item && !!categoriaSugerida && !!categoria
  const esFarmaco = !!categoria && ['farmacos', 'medicamentos'].includes(normalizaCategoria(categoria.nombre))
  const cant = Number(cantidad) || 0
  const infoTipo = esFarmaco ? tipoFarmaco(tipo) : null
  const esVacuna = esFarmaco && tipo === 'vacuna'
  const esDesinfectante = !!categoria && normalizaCategoria(categoria.nombre) === 'desinfectantes'
  // CB-125: el contenido de cada envase se pide cuando el ítem se cuenta por envases (frascos, tarros…)
  // CB-133: ahora en todas las categorías (Empaque, Insumos generales y las propias también)
  const pideContenido = necesitaContenido(unidad, esVacuna)
  const unidadesContenido = esFarmaco ? UNIDADES_CONTENIDO : UNIDADES_CONTENIDO.filter(u => u !== 'dosis')
  // Las unidades que le sirven al tipo; al editar, la que ya tenía no se pierde
  const unidades: string[] = infoTipo
    ? [...infoTipo.unidades, ...(item?.unidad_medida && unidad === item.unidad_medida && !(infoTipo.unidades as readonly string[]).includes(unidad) ? [unidad] : [])]
    : UNIDADES

  // CB-124: con tipo Vacuna, primero las del esquema (con su semana) y después las demás de la lista de la finca
  const sugeridas = esVacuna
    ? [...vacunasFinca.filter(v => v.en_esquema), ...vacunasFinca.filter(v => !v.en_esquema)]
        .filter(v => !nombreItem.trim() || normalizarVacuna(v.nombre).includes(normalizarVacuna(nombreItem)))
    : []
  const nombreExacto = esVacuna && vacunasFinca.some(v => normalizarVacuna(v.nombre) === normalizarVacuna(nombreItem))

  function cambiaTipo(v: string) {
    setTipo(v)
    const nuevo = tipoFarmaco(v)
    // Si la unidad no sirve para el tipo nuevo, se vuelve a elegir
    if (nuevo && !(nuevo.unidades as readonly string[]).includes(unidad)) setUnidad(nuevo.unidades.length <= 2 ? nuevo.unidades[0] : '')
  }

  // Cantidad por precio = total, y al revés: se escribe uno y el otro sale solo
  function cambiaCantidad(v: string) {
    setCantidad(v)
    const n = Number(v) || 0
    if (precioUnitario) setTotal(String(totalCompra(n, Number(precioUnitario))))
    else if (total && n > 0) setPrecioUnitario(String(precioDeCompra(n, Number(total))))
  }
  function cambiaPrecio(v: string) {
    setPrecioUnitario(v)
    setTotal(v && cant > 0 ? String(totalCompra(cant, Number(v))) : '')
  }
  function cambiaTotal(v: string) {
    setTotal(v)
    if (v && cant > 0) setPrecioUnitario(String(precioDeCompra(cant, Number(v))))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!categoria || !campos) { toast.error('Elige la categoría'); return }
    const form = new FormData(e.currentTarget)
    const vence = campos.vencimiento !== 'no' ? (form.get('fecha_vencimiento') as string || null) : null
    const compra = campos.fecha_compra !== 'no' ? (form.get('fecha_compra') as string || null) : null
    if (!item && campos.vencimiento === 'si' && !vence) { toast.error('Pon la fecha de vencimiento'); return }
    if (!item && campos.fecha_compra === 'si' && !compra) { toast.error('Pon la fecha de compra'); return }
    if (compra && compra > hoy) { toast.error('La fecha de compra no puede ser futura'); return }
    if (esFarmaco && !tipo) { toast.error('Elige qué tipo de fármaco es'); return }
    if (pideContenido && !(Number(contenido) > 0)) { toast.error('Pon cuánto trae cada envase (por ejemplo 500 ml): sirve para comparar precios'); return }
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

    // Escrito casi igual a una de la lista (mayúsculas, tildes, espacios): queda como está en la lista
    const escrito = nombreItem.trim()
    const deLista = esVacuna ? vacunasFinca.find(v => normalizarVacuna(v.nombre) === normalizarVacuna(escrito)) : null
    const nombre = deLista?.nombre.trim() ?? escrito
    if (!nombre) { toast.error('Pon el nombre del ítem'); setLoading(false); return }
    // CB-133: sin proveedor no se puede comparar el precio entre proveedores
    if (!item && !String(form.get('proveedor') ?? '').trim()) { toast.error('Escribe el proveedor para controlar el precio'); setLoading(false); return }
    const conDosis = esVacuna && unidad !== 'dosis' && Number(dosisPorUnidad) > 0
    const datos = {
      categoria_id: catId,
      nombre,
      descripcion: form.get('descripcion') as string || null,
      unidad_medida: unidad || null,
      // Lo que no aplica queda vacío: así no avisa stock bajo ni vencimiento
      cantidad_minima: campos.stock_minimo !== 'no' ? Number(minima || 0) : 0,
      proveedor: form.get('proveedor') as string || null,
      fecha_vencimiento: vence,
      fecha_compra: compra,
      // CB-132: la presentación ya no se pide en ninguna categoría (la dicen la unidad y el contenido de cada envase); lo guardado se conserva
      presentacion: item?.presentacion ?? null,
      tipo_farmaco: esFarmaco ? tipo : null,
      es_vacuna: esVacuna,
      dosis_por_unidad: conDosis ? Number(dosisPorUnidad) : null,
      contenido_envase: pideContenido ? Number(contenido) : null,
      contenido_unidad: pideContenido ? contenidoUnidad : null,
    }

    if (item) {
      const { error: errEdit } = await supabase.from('inventario').update(datos).eq('id', item.id)
      if (errEdit) {
        toast.error('No se pudo guardar: ' + errEdit.message)
      } else {
        // La vacuna se une por nombre: al cambiarlo se enlaza el nuevo, sin quitar nada de la lista
        if (!esVacuna || nombre !== item.nombre) await dbGenerico(supabase).from('vacunas_finca').update({ inventario_id: null }).eq('inventario_id', item.id)
        if (esVacuna) await enlazarVacunaConEsquema(supabase, fincaId, item.id, nombre)
        toast.success('Cambios guardados')
        onCreated()
        onClose()
      }
      setLoading(false)
      return
    }

    const { data: nuevo, error } = await supabase.from('inventario').insert({
      ...datos,
      finca_id: fincaId,
      // El stock entra como una compra (más abajo): así el costo llega a Finanzas y todo queda en el historial
      cantidad_actual: 0,
      precio_unitario: precioUnitario ? Number(precioUnitario) : null,
    }).select('id').single()

    if (error || !nuevo) {
      toast.error('Error al registrar: ' + (error?.message ?? ''))
    } else {
      // CB-111: la compra entra a Finanzas con cantidad × precio. Sin permiso de dinero queda "falta el costo".
      if (cant > 0) {
        const { data: u } = await supabase.auth.getUser()
        const costo = verDinero && Number(total) > 0 ? Number(total) : null
        const errCompra = await registrarCompra(supabase, {
          inventarioId: nuevo.id, cantidad: cant, fecha: compra ?? hoy,
          precioUnitario: verDinero && precioUnitario ? Number(precioUnitario) : null, costoTotal: costo,
          proveedor: form.get('proveedor') as string || null, usuarioId: u.user?.id ?? null, motivo: 'Compra inicial',
        })
        if (errCompra) toast.error('El ítem se creó pero no se pudo registrar la cantidad: ' + errCompra)
        else if (verDinero && Number(precioUnitario) > 0) {
          // CB-125: si el mismo producto ya se compró a otro proveedor, avisa cuál sale más barato (solo informa)
          const aviso = await avisoDeComparacion(supabase, nuevo.id, form.get('proveedor') as string || null)
          if (aviso) toast.info(aviso, { duration: 15000 })
        }
      }
      // CB-114: la vacuna del Inventario es la misma del esquema de la finca
      if (esVacuna) await enlazarVacunaConEsquema(supabase, fincaId, nuevo.id, nombre)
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
            <span><Ic n="caja" /></span> {item ? `Editar · ${item.nombre}` : `Agregar al Inventario${desdeCategoria ? ` · ${categoria!.nombre}` : ''}`}
          </DialogTitle>
        </DialogHeader>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 mt-2">
          {!desdeCategoria && (
            <div className="space-y-1.5">
              <Label>{item ? 'Categoría *' : '1. Categoría *'}</Label>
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
                  {onIrAEquipos && !item && <SelectItem value={EQUIPOS}>Equipos</SelectItem>}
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
              {esFarmaco && (
                <div className="space-y-1.5">
                  <Label>{item ? '¿Qué tipo de fármaco es? *' : `${desdeCategoria ? '1' : '2'}. ¿Qué tipo de fármaco es? *`}</Label>
                  <Select value={tipo} onValueChange={(v: string | null) => cambiaTipo(v ?? '')} items={Object.fromEntries(TIPOS_FARMACO.map(t => [t.v, t.t]))}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Elige el tipo" /></SelectTrigger>
                    <SelectContent>{TIPOS_FARMACO.map(t => <SelectItem key={t.v} value={t.v}>{t.t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="nombre">{item || (desdeCategoria && !esFarmaco) ? 'Nombre del ítem *' : `${esFarmaco && !desdeCategoria ? '3' : '2'}. Nombre del ítem *`}</Label>
                <div className="relative">
                  <Input id="nombre" name="nombre" value={nombreItem} autoComplete="off"
                    onChange={e => { setNombreItem(e.target.value); setSugAbierta(true) }}
                    onFocus={() => setSugAbierta(true)}
                    onBlur={() => setTimeout(() => setSugAbierta(false), 150)}
                    onKeyDown={e => { if (e.key === 'Escape') setSugAbierta(false) }}
                    placeholder={`Ej: ${infoTipo?.ejemplo ?? (fija ? fija.ejemplos.split(',')[0] : 'Cascarilla')}`} required autoFocus={!esFarmaco} />
                  {sugAbierta && sugeridas.length > 0 && !(nombreExacto && sugeridas.length === 1) && (
                    <ul role="listbox" aria-label="Vacunas sugeridas" className="absolute left-0 right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                      {sugeridas.map(v => (
                        <li key={v.nombre} role="option" aria-selected={normalizarVacuna(v.nombre) === normalizarVacuna(nombreItem)}>
                          <button type="button" className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-green-50"
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => { setNombreItem(v.nombre.trim()); setSugAbierta(false) }}>
                            <span>{v.nombre.trim()}</span>
                            {v.en_esquema && <span className="shrink-0 text-xs text-green-700">Del esquema{v.semana_vida != null ? ` · semana ${v.semana_vida}` : ''}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {esVacuna && nombreItem.trim() && !nombreExacto && (
                  <p className="text-xs text-gray-500">Vacuna nueva: queda en la lista de la finca, pero no entra sola al esquema.</p>
                )}
              </div>


              <div className={item ? 'space-y-1.5' : 'grid grid-cols-2 gap-3'}>
                {!item && (
                  <div className="space-y-1.5">
                    <Label htmlFor="cantidad_actual">Cantidad comprada *</Label>
                    <Input id="cantidad_actual" type="number" step="any" min="0" value={cantidad} onChange={e => cambiaCantidad(e.target.value)} placeholder="Ej: 5.000" required />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>Unidad de medida</Label>
                  <Select onValueChange={(v: string | null) => setUnidad(v ?? '')} value={unidad}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={esFarmaco && !tipo ? 'Elige primero el tipo' : 'Unidad'} />
                    </SelectTrigger>
                    <SelectContent>
                      {unidades.map(u => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {esVacuna && unidad !== 'dosis' && (
                <div className="space-y-1.5 rounded-lg bg-purple-50 p-3">
                  <Label htmlFor="dosis_unidad">Dosis que trae cada frasco</Label>
                  <Input id="dosis_unidad" type="number" value={dosisPorUnidad} onChange={e => setDosisPorUnidad(e.target.value)} placeholder="Ej: 1.000" />
                  <p className="text-xs text-purple-800">Al vacunar, el stock baja una dosis por ave. Sin este dato, cada frasco cuenta como una dosis.</p>
                </div>
              )}

              {pideContenido && (
                <div className="space-y-1.5 rounded-lg bg-blue-50 p-3">
                  <Label htmlFor="contenido_envase">Contenido de cada envase *</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Input id="contenido_envase" type="number" step="any" min="0" value={contenido} onChange={e => setContenido(e.target.value)} placeholder="Ej: 500" />
                    <Select onValueChange={(v: string | null) => setContenidoUnidad(v ?? 'ml')} value={contenidoUnidad}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {unidadesContenido.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-blue-800">Cuánto trae cada envase, para saber cuánto cuesta cada {contenidoUnidad === 'litros' ? 'ml' : contenidoUnidad === 'kg' ? 'g' : contenidoUnidad === 'unidades' ? 'unidad' : ['cubetas', 'bandejas', 'bolsas'].includes(contenidoUnidad) ? contenidoUnidad.slice(0, -1) : contenidoUnidad} y comparar proveedores.</p>
                  {cant > 0 && Number(contenido) > 0 && (
                    <p className="text-xs font-medium text-gray-800">
                      {cant.toLocaleString('es-CO')} {unidad} · {(cant * Number(contenido)).toLocaleString('es-CO', { maximumFractionDigits: 2 })} {contenidoUnidad}
                    </p>
                  )}
                </div>
              )}

              {verDinero && !item && (
                <div className="space-y-1.5 rounded-lg bg-gray-50 p-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="precio_unitario">Precio por unidad</Label>
                      <CurrencyInput value={precioUnitario} onValueChange={cambiaPrecio} placeholder="Ej: 450" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Total de la compra</Label>
                      <CurrencyInput value={total} onValueChange={cambiaTotal} placeholder="Ej: 45.000" />
                    </div>
                  </div>
                  {esVacuna && Number(dosisPorUnidad) > 0 && unidad !== 'dosis' && Number(precioUnitario) > 0 && (
                    <p className="rounded-md bg-purple-50 px-2 py-1.5 text-xs text-purple-900">
                      Precio por dosis: <b>$ {(Number(precioUnitario) / Number(dosisPorUnidad)).toLocaleString('es-CO', { maximumFractionDigits: 2 })}</b> (frasco de {Number(dosisPorUnidad).toLocaleString('es-CO')} dosis)
                    </p>
                  )}
                  <p className="text-xs text-gray-500">
                    {cant > 0 && Number(total) > 0
                      ? `${cant.toLocaleString('es-CO')} × $ ${Number(precioUnitario).toLocaleString('es-CO')} = $ ${Number(total).toLocaleString('es-CO')}. Entra a Finanzas como costo en la fecha de la compra.`
                      : 'Escribe el precio de cada unidad o el total: el otro sale solo y entra a Finanzas como costo. Si no lo sabes, déjalo vacío.'}
                  </p>
                </div>
              )}
              {!verDinero && !item && <p className="text-xs text-gray-500">El Administrador completa el costo de la compra después; mientras tanto sale «falta el costo».</p>}

              {campos.stock_minimo !== 'no' && (
                <div className="space-y-1.5">
                  <Label htmlFor="cantidad_minima">Stock mínimo (avisa)</Label>
                  <Input id="cantidad_minima" type="number" step="any" min="0" value={minima} onChange={e => setMinima(e.target.value)} placeholder="Ej: 1.200" />
                </div>
              )}

              {(campos.vencimiento !== 'no' || campos.fecha_compra !== 'no') && (
                <div className="grid grid-cols-2 gap-3">
                  {campos.fecha_compra !== 'no' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fecha_compra">{etiqueta('Fecha de compra', campos.fecha_compra)}</Label>
                      <Input id="fecha_compra" name="fecha_compra" type="date" max={hoy} defaultValue={item?.fecha_compra ?? ''} required={!item && campos.fecha_compra === 'si'} />
                    </div>
                  )}
                  {campos.vencimiento !== 'no' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fecha_vencimiento">{etiqueta('Vencimiento', campos.vencimiento)}</Label>
                      <Input id="fecha_vencimiento" name="fecha_vencimiento" type="date" defaultValue={item?.fecha_vencimiento ?? ''} required={!item && campos.vencimiento === 'si'} />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="proveedor">{item ? 'Proveedor' : 'Proveedor *'}</Label>
                <Input id="proveedor" name="proveedor" defaultValue={item?.proveedor ?? ''} placeholder="Ej: Agroveterinaria" required={!item} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="descripcion">Descripción (opcional)</Label>
                <Textarea id="descripcion" name="descripcion" defaultValue={item?.descripcion ?? ''} placeholder="Notas adicionales..." rows={2} />
              </div>

            </>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 bg-green-700 hover:bg-green-800 text-white" disabled={loading || !campos}>
              {loading ? 'Guardando...' : item ? 'Guardar cambios' : 'Agregar al Inventario'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
