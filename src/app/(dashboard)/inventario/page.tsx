'use client'

import { necesitaContenido } from '@/lib/comparacionPrecios'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import ComprasDelItem from '@/components/agro/ComprasDelItem'
import RegistrarInventarioModal from '@/components/agro/RegistrarInventarioModal'
import EquiposInventario from '@/components/agro/EquiposInventario'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { EspecieFinca } from '@/lib/especies'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { esDeInventario, normalizaCategoria, CATEGORIAS_FUERA_DE_INVENTARIO, CATEGORIAS_FIJAS, camposDeCategoria, NOMBRES_CAMPO, type CampoInventario } from '@/lib/inventario'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useVerDinero, usePermisos } from '@/components/agro/RolProvider'
import PantallaVacia from '@/components/agro/comun/PantallaVacia'
import CompraInventarioModal, { type CompraSinCosto } from '@/components/agro/CompraInventarioModal'
import VacunarDesdeInventarioModal from '@/components/agro/VacunarDesdeInventarioModal'
import { enlazarVacunaConEsquema, tipoFarmaco } from '@/lib/inventario'

type Item = {
  id: string
  nombre: string
  descripcion: string | null
  unidad_medida: string | null
  cantidad_actual: number
  cantidad_minima: number
  precio_unitario: number | null
  proveedor: string | null
  fecha_vencimiento: string | null
  fecha_compra: string | null
  es_vacuna: boolean
  dosis_por_unidad: number | null
  presentacion: string | null
  categoria_id: string | null
  tipo_farmaco: string | null
  mecanismo: string | null
  contenido_envase: number | null
  contenido_unidad: string | null
  tipo_alimento_aves_id: string | null
  tipo_alimento_cerdos_id: string | null
  tipo_alimento_pollo_id: string | null
  inventario_categorias: { nombre: string; color: string; campos: string[] | null } | null
}

/** Pestaña: General, Equipos o "cat:<nombre>" */
type Tab = string

const TABLA_EQUIPOS: Record<EspecieFinca, 'equipos_aves' | 'equipos_cerdos' | 'equipos_pollo'> = {
  aves_ponedoras: 'equipos_aves',
  cerdos: 'equipos_cerdos',
  pollo_engorde: 'equipos_pollo',
}

/** CB-108: las fijas además de Equipos (que va en su tabla); cada finca agrega sus categorías (CB-23) */
const CATEGORIAS_BASE = CATEGORIAS_FIJAS.map(c => c.nombre)
const ICONO_CATEGORIA: Record<string, NombreIcono> = { farmacos: 'medicamento', desinfectantes: 'desinfeccion', empaque: 'huevo', 'insumos generales': 'caja' }

/** El nombre de la categoría de un ítem, normalizado ("medicamentos" cuenta como fármacos); '' si no tiene */
function categoriaDe(i: Item): string {
  const cat = i.inventario_categorias?.nombre ? normalizaCategoria(i.inventario_categorias.nombre) : ''
  return cat === 'medicamentos' ? 'farmacos' : cat
}

/** Los campos que usa la categoría del ítem (CB-108); lo que no aplica no avisa */
function camposDe(i: Item) {
  return camposDeCategoria(i.inventario_categorias?.nombre, i.inventario_categorias?.campos)
}

function venceEn30(i: Item) {
  if (!i.fecha_vencimiento || camposDe(i).vencimiento === 'no') return false
  const diff = (new Date(i.fecha_vencimiento + 'T00:00:00').getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  return diff <= 30 && diff >= 0
}

function stockBajo(i: Item) {
  return camposDe(i).stock_minimo !== 'no' && i.cantidad_minima > 0 && i.cantidad_actual <= i.cantidad_minima
}

export default function InventarioPage() {
  const verDinero = useVerDinero()
  // El Dueño en "Solo ver resultados" no agrega: ve a quién avisarle (CB-97)
  const { soloVer } = usePermisos()
  const { fincaActual, loading: fincaLoading } = useFinca()
  const [items, setItems] = useState<Item[]>([])
  const [categoriasDb, setCategoriasDb] = useState<{ id: string; nombre: string; campos: string[] | null }[]>([])
  const [equipos, setEquipos] = useState<{ total: number; falla: number }>({ total: 0, falla: 0 })
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [nuevaCategoria, setNuevaCategoria] = useState(false)
  const [tab, setTab] = useState<Tab>('general')
  const [borrandoId, setBorrandoId] = useState<string | null>(null)
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null)
  // CB-111: compras sin costo (las registró quien no ve dinero) y el formulario de compra
  const [sinCosto, setSinCosto] = useState<Record<string, CompraSinCosto[]>>({})
  // CB-134: el ítem cuyas compras están desplegadas
  const [abierto, setAbierto] = useState<string | null>(null)
  const [comprando, setComprando] = useState<{ item: Item; pendiente: CompraSinCosto | null } | null>(null)
  // CB-113 y CB-114: marcar una vacuna y vacunar desde el ítem
  const [vacunando, setVacunando] = useState<Item | null>(null)
  // CB-119: el ítem que se está editando
  const [editando, setEditando] = useState<Item | null>(null)
  const [marcandoVacuna, setMarcandoVacuna] = useState<Item | null>(null)

  // Equipos de la especie principal (por ahora una finca puede tener varias especies)
  const especie = (fincaActual?.tipo_produccion?.[0] ?? null) as EspecieFinca | null

  async function fetchInventario() {
    if (!fincaActual) return
    setLoading(true)
    const supabase = createClient()
    const [{ data }, { data: cats }, eq] = await Promise.all([
      supabase
        .from('inventario')
        .select('*, inventario_categorias(nombre, color, campos)')
        .eq('finca_id', fincaActual.id)
        .order('nombre'),
      supabase.from('inventario_categorias').select('id, nombre, campos').eq('finca_id', fincaActual.id).order('nombre'),
      especie
        ? supabase.from(TABLA_EQUIPOS[especie]).select('estado').eq('finca_id', fincaActual.id)
        : Promise.resolve({ data: [] as { estado: string }[] }),
    ])
    // CB-24: el huevo y el alimento se llevan en sus propias pantallas
    const lista = ((data ?? []) as Item[]).filter(esDeInventario)
    setItems(lista)
    if (lista.length) {
      const { data: movs } = await supabase.from('movimientos_inventario').select('id, inventario_id, cantidad, fecha')
        .in('inventario_id', lista.map(i => i.id)).eq('tipo', 'entrada').is('costo_total', null)
      const porItem: Record<string, CompraSinCosto[]> = {}
      for (const m of movs ?? []) (porItem[m.inventario_id] ??= []).push({ id: m.id, cantidad: Number(m.cantidad), fecha: m.fecha })
      setSinCosto(porItem)
    } else setSinCosto({})
    setCategoriasDb((cats ?? []).filter(c => !CATEGORIAS_FUERA_DE_INVENTARIO.includes(normalizaCategoria(c.nombre))))
    const filasEq = (eq.data ?? []) as { estado: string }[]
    setEquipos({ total: filasEq.length, falla: filasEq.filter(e => e.estado === 'falla').length })
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchInventario() }, [fincaActual])
  // El registro por pasos del Resumen lleva directo a Equipos (CB-62)
  useEffect(() => { if (new URLSearchParams(window.location.search).get('pestana') === 'equipos') setTab('equipos') }, [])

  async function eliminarItem(id: string) {
    if (confirmandoId !== id) { setConfirmandoId(id); return }
    setConfirmandoId(null)
    setBorrandoId(id)
    const item = items.find(i => i.id === id)
    const supabase = createClient()
    const { error } = await supabase.from('inventario').delete().eq('id', id)
    if (error) {
      toast.error('Error al eliminar el ítem')
    } else {
      setItems(prev => prev.filter(i => i.id !== id))
      toast.success(`Ítem eliminado del inventario: ${item?.nombre ?? ''}`)
    }
    setBorrandoId(null)
  }

  // Los cuadros: las tres de siempre (aunque estén vacías) y las que haya creado la finca
  const cuadros = [
    ...CATEGORIAS_BASE.map(b => categoriasDb.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(b))?.nombre ?? b),
    ...categoriasDb.filter(c => normalizaCategoria(c.nombre) !== 'medicamentos' && !CATEGORIAS_BASE.some(b => normalizaCategoria(b) === normalizaCategoria(c.nombre))).map(c => c.nombre),
  ]
  const claveDe = (nombre: string) => `cat:${normalizaCategoria(nombre)}`
  const porCuadro = (nombre: string) => items.filter(i => categoriaDe(i) === normalizaCategoria(nombre))
  const cuadroActual = tab.startsWith('cat:') ? cuadros.find(c => claveDe(c) === tab) ?? null : null

  const itemsVista = tab === 'general' ? items : cuadroActual ? porCuadro(cuadroActual) : []
  // En una categoría solo salen las columnas de los campos que usa (CB-108)
  const camposVista = cuadroActual ? camposDeCategoria(cuadroActual, categoriasDb.find(c => normalizaCategoria(c.nombre) === normalizaCategoria(cuadroActual))?.campos) : null
  const ver = (c: CampoInventario) => !camposVista || camposVista[c] !== 'no'
  const bajos = itemsVista.filter(stockBajo)
  const porVencer = itemsVista.filter(venceEn30)

  // CB-108: Fármacos, Desinfectantes, Empaque, Equipos, Insumos generales y luego las de la finca. Ya no hay Otros.
  const tabCuadro = (c: string) => ({ id: claveDe(c), label: c, icon: ICONO_CATEGORIA[normalizaCategoria(c)] ?? 'caja' as NombreIcono, cuantos: porCuadro(c).length })
  const TABS: { id: Tab; label: string; icon: NombreIcono; cuantos: number }[] = [
    { id: 'general', label: 'General', icon: 'inventario', cuantos: items.length + equipos.total },
    ...cuadros.slice(0, 3).map(tabCuadro),
    { id: 'equipos', label: 'Equipos', icon: 'ajustes', cuantos: equipos.total },
    ...cuadros.slice(3).map(tabCuadro),
  ]

  const puedeAgregar = tab !== 'equipos' && !soloVer
  // CB-97: sin ningún ítem ni equipo, el General es una pantalla vacía; una categoría vacía, su versión corta
  const inventarioVacio = !loading && items.length === 0 && equipos.total === 0
  const vistaVacia = !loading && tab !== 'equipos' && (tab === 'general' ? inventarioVacio : itemsVista.length === 0)
  const avisoSinPermiso = 'Avisa al Administrador o Zootecnista para que agregue el inventario'
  const categoriaSugerida = cuadroActual ?? undefined
  const nombreCategoria = (i: Item) => cuadros.find(c => normalizaCategoria(c) === categoriaDe(i)) ?? 'Sin categoría'

  if (fincaLoading) return <PageSkeleton />

  return (
    <>
      <RegistrarInventarioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        fincaId={fincaActual?.id ?? ''}
        categoriaSugerida={categoriaSugerida}
        onIrAEquipos={() => setTab('equipos')}
        onCreated={fetchInventario}
      />
      {fincaActual && editando && (
        <RegistrarInventarioModal open item={editando} onClose={() => setEditando(null)} fincaId={fincaActual.id} onCreated={fetchInventario} />
      )}
      <CompraInventarioModal open={!!comprando} onClose={() => setComprando(null)} item={comprando?.item ?? null}
        pendiente={comprando?.pendiente ?? null} onHecho={fetchInventario} />
      {fincaActual && vacunando && (
        <VacunarDesdeInventarioModal open onClose={() => setVacunando(null)} fincaId={fincaActual.id} vacuna={vacunando.nombre} onHecho={fetchInventario} />
      )}
      {fincaActual && marcandoVacuna && (
        <MarcarVacunaModal item={marcandoVacuna} fincaId={fincaActual.id} onClose={() => setMarcandoVacuna(null)} onHecho={fetchInventario} />
      )}
      {fincaActual && (
        <NuevaCategoriaInventarioModal open={nuevaCategoria} onClose={() => setNuevaCategoria(false)} fincaId={fincaActual.id}
          existentes={[...cuadros, 'Equipos']} onCreada={nombre => { setNuevaCategoria(false); fetchInventario(); setTab(claveDe(nombre)) }} />
      )}

      <div className="p-4 md:p-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl md:text-3xl font-medium text-gray-900">Gestión de Inventario</h2>
            <p className="mt-1 text-gray-500">
              {fincaActual ? `Finca: ${fincaActual.nombre} · fármacos, desinfectantes, empaque, equipos e insumos generales` : 'Selecciona una finca'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setNuevaCategoria(true)} disabled={!fincaActual}>
              <Ic n="mas" /> Agregar categoría
            </Button>
            {puedeAgregar && (
              <Button className="bg-green-700 text-white hover:bg-green-800" onClick={() => setModalOpen(true)} disabled={!fincaActual}>
                + Agregar ítem{cuadroActual ? ` a ${cuadroActual}` : ''}
              </Button>
            )}
          </div>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto border-b border-gray-200 [scrollbar-width:none]">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); setConfirmandoId(null) }}
              className={cn(
                '-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                tab === t.id ? 'border-green-700 text-green-900' : 'border-transparent text-gray-500 hover:text-gray-800'
              )}
            >
              <Ic n={t.icon} className={cn('size-4', tab === t.id ? 'text-green-700' : 'text-gray-400')} />
              {t.label}
              <span className={cn('rounded-full px-1.5 text-xs tabular-nums', tab === t.id ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500')}>
                {loading ? '…' : t.cuantos}
              </span>
            </button>
          ))}
        </div>

        {tab === 'equipos' ? (
          fincaActual && especie ? (
            <EquiposInventario
              fincaId={fincaActual.id}
              especie={especie}
              onConteo={total => setEquipos(prev => ({ ...prev, total }))}
            />
          ) : null
        ) : (
        vistaVacia ? (
          tab === 'general' ? (
            <PantallaVacia icono="inventario" titulo="Aún no hay nada en el inventario"
              frase={puedeAgregar ? 'Agrega tu primer ítem: fármacos, desinfectantes, empaque, equipos o insumos generales' : avisoSinPermiso}
              boton={puedeAgregar ? { texto: 'Agregar ítem', onClick: () => setModalOpen(true) } : undefined} />
          ) : (
            <PantallaVacia corta icono={ICONO_CATEGORIA[normalizaCategoria(cuadroActual ?? '')] ?? 'caja'}
              titulo={`Aún no hay nada en ${cuadroActual ?? 'esta categoría'}`}
              frase={puedeAgregar ? 'Agrega el primero' : avisoSinPermiso}
              boton={puedeAgregar ? { texto: `Agregar ítem${cuadroActual ? ` a ${cuadroActual}` : ''}`, onClick: () => setModalOpen(true) } : undefined} />
          )
        ) : (
        <>
        {tab === 'general' && (
          <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
            {cuadros.map(c => {
              const lista = porCuadro(c)
              const bajosC = lista.filter(stockBajo).length
              return (
                <TarjetaCategoria key={c}
                  icono={ICONO_CATEGORIA[normalizaCategoria(c)] ?? 'caja'} titulo={c} onClick={() => setTab(claveDe(c))} cargando={loading}
                  valor={`${lista.length} ítem${lista.length === 1 ? '' : 's'}`}
                  detalle={lista.length === 0 ? 'Vacía: agrega sus ítems' : bajosC > 0 ? <span className="text-red-600">{bajosC} con stock bajo</span> : 'stock al día'}
                />
              )
            })}
            <TarjetaCategoria
              icono="ajustes" titulo="Equipos" onClick={() => setTab('equipos')} cargando={loading}
              valor={`${equipos.total} equipo${equipos.total === 1 ? '' : 's'}`}
              detalle={equipos.falla > 0 ? <span className="text-red-600">{equipos.falla} con falla</span> : 'ninguno con falla'}
            />
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2 text-sm">
          <Badge className="bg-blue-50 px-3 py-1 text-blue-700">{itemsVista.length} ítem{itemsVista.length === 1 ? '' : 's'}</Badge>
          <Badge className={cn('px-3 py-1', bajos.length > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-500')}>{bajos.length} con stock bajo</Badge>
          <Badge className={cn('px-3 py-1', porVencer.length > 0 ? 'bg-orange-50 text-orange-700' : 'bg-gray-50 text-gray-500')}>{porVencer.length} por vencer en 30 días</Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tab === 'general' ? 'Todo el inventario' : `${cuadroActual} en inventario`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : itemsVista.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <span className="mb-4 text-5xl text-gray-300"><Ic n="caja" /></span>
                <p className="text-lg font-semibold text-gray-700">Sin ítems</p>
                {puedeAgregar && (
                  <Button className="mt-5 bg-green-700 text-white hover:bg-green-800" onClick={() => setModalOpen(true)}>
                    Agregar ítem
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    {tab === 'general' && <TableHead>Categoría</TableHead>}
                    <TableHead>Cantidad</TableHead>
                    {ver('stock_minimo') && <TableHead>Mínimo</TableHead>}
                    {verDinero && <TableHead>Precio unit.</TableHead>}
                    {ver('vencimiento') && <TableHead>Vencimiento</TableHead>}
                    {ver('fecha_compra') && <TableHead>Compra</TableHead>}
                    <TableHead>Estado</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itemsVista.map(item => {
                    const bajo = stockBajo(item)
                    const vence = venceEn30(item)
                    return (
                      <Fragment key={item.id}>
                      <TableRow className={cn('cursor-pointer', bajo ? 'bg-red-50' : '')} aria-expanded={abierto === item.id}
                        onClick={e => { if (!(e.target as HTMLElement).closest('button, a, input')) setAbierto(abierto === item.id ? null : item.id) }}>
                        <TableCell>
                          <p className="font-medium">
                            {item.nombre}
                            {(item.es_vacuna || (item.tipo_farmaco && item.tipo_farmaco !== 'otro')) && <Badge className="ml-1.5 bg-purple-100 text-purple-800">{tipoFarmaco(item.tipo_farmaco)?.t ?? 'Vacuna'}</Badge>}
                          </p>
                          {item.es_vacuna && item.dosis_por_unidad && <p className="text-xs text-gray-500">{Number(item.dosis_por_unidad).toLocaleString('es-CO')} dosis por unidad</p>}
                          {item.descripcion && <p className="text-xs text-gray-400">{item.descripcion}</p>}
                        </TableCell>
                        {tab === 'general' && (
                          <TableCell><Badge variant="secondary">{nombreCategoria(item)}</Badge></TableCell>
                        )}
                        <TableCell className={`font-semibold tabular-nums ${bajo || item.cantidad_actual < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                          {Number(item.cantidad_actual).toLocaleString('es-CO', { maximumFractionDigits: 2 })} {item.unidad_medida ?? ''}
                          {/* CB-133 y CB-139: en envases y en contenido: «10 cajas · 3.000 cubetas» */}
                          {Number(item.contenido_envase) > 0 && item.contenido_unidad && !item.es_vacuna && (
                            <> · {(Number(item.cantidad_actual) * Number(item.contenido_envase)).toLocaleString('es-CO', { maximumFractionDigits: 2 })} {item.contenido_unidad}</>
                          )}
                          {!(Number(item.contenido_envase) > 0) && necesitaContenido(item.unidad_medida, !!item.es_vacuna) && (
                            <span className="block text-xs font-normal text-amber-700">Falta cuánto trae cada envase</span>
                          )}
                          {/* CB-130: la vacuna se controla en dosis, no solo en frascos */}
                          {item.es_vacuna && Number(item.dosis_por_unidad) > 0 && item.unidad_medida !== 'dosis' && (
                            <span className="block text-xs font-normal text-purple-700">
                              {(Number(item.cantidad_actual) * Number(item.dosis_por_unidad)).toLocaleString('es-CO', { maximumFractionDigits: 0 })} dosis
                            </span>
                          )}
                        </TableCell>
                        {ver('stock_minimo') && <TableCell className="text-sm text-gray-500">
                          {camposDe(item).stock_minimo !== 'no' && item.cantidad_minima > 0 ? `${Number(item.cantidad_minima).toLocaleString('es-CO')} ${item.unidad_medida ?? ''}` : '—'}
                        </TableCell>}
                        {verDinero && (
                          <TableCell className="text-sm">
                            {item.precio_unitario ? `$${item.precio_unitario.toLocaleString('es-CO')}` : '—'}
                          </TableCell>
                        )}
                        {ver('vencimiento') && <TableCell className={`text-sm ${vence ? 'font-medium text-orange-600' : 'text-gray-600'}`}>
                          {item.fecha_vencimiento && camposDe(item).vencimiento !== 'no' ? new Date(item.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CO') : '—'}
                        </TableCell>}
                        {ver('fecha_compra') && <TableCell className="text-sm text-gray-600">
                          {item.fecha_compra ? new Date(item.fecha_compra + 'T00:00:00').toLocaleDateString('es-CO') : '—'}
                        </TableCell>}
                        <TableCell>
                          {(sinCosto[item.id]?.length ?? 0) > 0 && (
                            verDinero && !soloVer ? (
                              <button className="mb-1 block" onClick={() => setComprando({ item, pendiente: sinCosto[item.id][0] })} title="Completar el costo para que cuente en Finanzas">
                                <Badge className="bg-amber-100 text-amber-800">Falta el costo · completar</Badge>
                              </button>
                            ) : (
                              <Badge className="mb-1 bg-amber-100 text-amber-800">Falta el costo</Badge>
                            )
                          )}
                          {bajo ? (
                            <Badge className="bg-red-100 text-red-700">Stock bajo</Badge>
                          ) : vence ? (
                            <Badge className="bg-orange-100 text-orange-700">Por vencer</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700">OK</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1">
                          {!soloVer && confirmandoId !== item.id && (
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setComprando({ item, pendiente: null })} title="Registrar una compra de este ítem">
                              <Ic n="mas" /> Compra
                            </Button>
                          )}
                          {!soloVer && confirmandoId !== item.id && categoriaDe(item) === 'farmacos' && !item.es_vacuna && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-purple-700" onClick={() => setMarcandoVacuna(item)}>Marcar vacuna</Button>
                          )}
                          {!soloVer && confirmandoId !== item.id && item.es_vacuna && especie === 'aves_ponedoras' && (
                            <Button size="sm" className="h-7 bg-purple-700 px-2 text-xs text-white hover:bg-purple-800" onClick={() => setVacunando(item)}>Vacunar</Button>
                          )}
                          {!soloVer && confirmandoId !== item.id && (
                            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setEditando(item)} aria-label={`Editar ${item.nombre}`} title="Editar">
                              <Ic n="editar" />
                            </Button>
                          )}
                          {confirmandoId === item.id ? (
                            <div className="flex gap-1">
                              <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" disabled={borrandoId === item.id} onClick={() => eliminarItem(item.id)}>
                                Confirmar
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setConfirmandoId(null)}>
                                Cancelar
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-red-500 hover:bg-red-50 hover:text-red-700" onClick={() => eliminarItem(item.id)}>
                              <Ic n="borrar" />
                            </Button>
                          )}
                          </div>
                        </TableCell>
                      </TableRow>
                      {abierto === item.id && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={12} className="bg-gray-50/60 p-3">
                            <ComprasDelItem itemId={item.id} unidad={item.unidad_medida ?? ''} onCambio={fetchInventario} soloLectura={soloVer}
                              onNuevaCompra={soloVer ? undefined : () => setComprando({ item, pendiente: null })} />
                          </TableCell>
                        </TableRow>
                      )}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>
        </>
        )
        )}
      </div>
    </>
  )
}

/** CB-23: las categorías se crean con un botón general, no desde cada cuadro */
function NuevaCategoriaInventarioModal({ open, onClose, fincaId, existentes, onCreada }: {
  open: boolean; onClose: () => void; fincaId: string; existentes: string[]; onCreada: (nombre: string) => void
}) {
  const [nombre, setNombre] = useState('')
  // CB-108: qué campos usa la categoría nueva; sin ninguno, solo nombre y cantidad
  const [campos, setCampos] = useState<CampoInventario[]>([])
  const [guardando, setGuardando] = useState(false)
  async function crear() {
    const n = nombre.trim()
    if (!n) { toast.error('Escribe el nombre de la categoría'); return }
    const clave = normalizaCategoria(n)
    if (CATEGORIAS_FUERA_DE_INVENTARIO.includes(clave)) { toast.error(`${n} no va en Inventario: se lleva en su propia pantalla`); return }
    if (existentes.some(e => normalizaCategoria(e) === clave)) { toast.error(`Ya hay una categoría que se llama ${n}`); return }
    setGuardando(true)
    const { error } = await createClient().from('inventario_categorias').insert({ finca_id: fincaId, nombre: n, campos })
    setGuardando(false)
    if (error) { toast.error('No se pudo crear la categoría'); return }
    toast.success(`Categoría ${n} creada`)
    setNombre('')
    setCampos([])
    onCreada(n)
  }
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Agregar categoría</DialogTitle></DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="nombre-cat-inv">Nombre</Label>
          <Input id="nombre-cat-inv" placeholder="Ej: Calefacción" maxLength={40} value={nombre} onChange={e => setNombre(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); crear() } }} />
          <p className="text-xs text-gray-500">Sale como un cuadro nuevo, vacío, para agregarle sus ítems.</p>
        </div>
        <div className="space-y-2">
          <Label>¿Qué datos piden sus ítems?</Label>
          {(Object.keys(NOMBRES_CAMPO) as CampoInventario[]).map(c => (
            <label key={c} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-green-700" checked={campos.includes(c)}
                onChange={e => setCampos(prev => e.target.checked ? [...prev, c] : prev.filter(x => x !== c))} />
              {NOMBRES_CAMPO[c]}
            </label>
          ))}
          <p className="text-xs text-gray-500">Sin ninguno marcado, sus ítems solo piden nombre y cantidad.</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={crear} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">
            {guardando ? 'Creando…' : 'Crear categoría'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function TarjetaCategoria({ icono, titulo, valor, detalle, onClick, cargando }: {
  icono: NombreIcono
  titulo: string
  valor: string
  detalle: ReactNode
  onClick: () => void
  cargando: boolean
}) {
  return (
    <button
      onClick={onClick}
      className="superficie flex flex-col rounded-2xl p-4 text-left transition-colors hover:ring-1 hover:ring-green-300"
    >
      <span className="flex items-center gap-2 text-sm font-medium text-gray-600">
        <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600"><Ic n={icono} className="size-4" /></span>
        {titulo}
      </span>
      {cargando
        ? <Skeleton className="mt-3 h-7 w-24" />
        : <span className="mt-3 text-xl font-semibold text-gray-900 tabular-nums">{valor}</span>}
      <span className="mt-0.5 text-xs text-gray-500">{detalle}</span>
    </button>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-6 p-8">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )
}

/** CB-113: un fármaco ya registrado se marca como vacuna y se dice cuántas dosis trae cada unidad */
function MarcarVacunaModal({ item, fincaId, onClose, onHecho }: { item: Item; fincaId: string; onClose: () => void; onHecho: () => void }) {
  const [dosis, setDosis] = useState('')
  const [guardando, setGuardando] = useState(false)
  async function guardar() {
    setGuardando(true)
    const supabase = createClient()
    const { error } = await supabase.from('inventario').update({ es_vacuna: true, tipo_farmaco: 'vacuna', dosis_por_unidad: Number(dosis) > 0 ? Number(dosis) : null }).eq('id', item.id)
    if (!error) await enlazarVacunaConEsquema(supabase, fincaId, item.id, item.nombre)
    setGuardando(false)
    if (error) { toast.error('No se pudo marcar: ' + error.message); return }
    toast.success(`${item.nombre} quedó como vacuna: al vacunar, el stock baja solo`)
    onHecho()
    onClose()
  }
  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Marcar {item.nombre} como vacuna</DialogTitle></DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="dosis-marcar">Dosis que trae cada unidad (frasco)</Label>
          <Input id="dosis-marcar" type="number" value={dosis} onChange={e => setDosis(e.target.value)} placeholder="Ej: 1.000" />
          <p className="text-xs text-gray-500">Al vacunar, el stock baja una dosis por ave. Sin este dato, cada unidad cuenta como una dosis. También queda en la lista de vacunas de la finca.</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={guardar} disabled={guardando} className="bg-purple-700 text-white hover:bg-purple-800">{guardando ? 'Guardando…' : 'Marcar como vacuna'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
