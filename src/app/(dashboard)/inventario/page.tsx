'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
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
import { esDeInventario, normalizaCategoria, CATEGORIAS_FUERA_DE_INVENTARIO } from '@/lib/inventario'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useVerDinero, usePermisos } from '@/components/agro/RolProvider'
import PantallaVacia from '@/components/agro/comun/PantallaVacia'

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
  tipo_alimento_aves_id: string | null
  tipo_alimento_cerdos_id: string | null
  tipo_alimento_pollo_id: string | null
  inventario_categorias: { nombre: string; color: string } | null
}

/** Pestaña: General, Equipos, Otros (sin categoría) o "cat:<nombre>" */
type Tab = string

const TABLA_EQUIPOS: Record<EspecieFinca, 'equipos_aves' | 'equipos_cerdos' | 'equipos_pollo'> = {
  aves_ponedoras: 'equipos_aves',
  cerdos: 'equipos_cerdos',
  pollo_engorde: 'equipos_pollo',
}

/** CB-24: lo que lleva el Inventario además de los equipos; cada finca agrega sus categorías (CB-23) */
const CATEGORIAS_BASE = ['Fármacos', 'Insumos', 'Objetos']
const ICONO_CATEGORIA: Record<string, NombreIcono> = { farmacos: 'medicamento', insumos: 'caja', objetos: 'inventario' }

/** El nombre de la categoría de un ítem, normalizado ("medicamentos" cuenta como fármacos); '' si no tiene */
function categoriaDe(i: Item): string {
  const cat = i.inventario_categorias?.nombre ? normalizaCategoria(i.inventario_categorias.nombre) : ''
  return cat === 'medicamentos' ? 'farmacos' : cat
}

function venceEn30(i: Item) {
  if (!i.fecha_vencimiento) return false
  const diff = (new Date(i.fecha_vencimiento + 'T00:00:00').getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  return diff <= 30 && diff >= 0
}

function stockBajo(i: Item) {
  return i.cantidad_minima > 0 && i.cantidad_actual <= i.cantidad_minima
}

export default function InventarioPage() {
  const verDinero = useVerDinero()
  // El Dueño en "Solo ver resultados" no agrega: ve a quién avisarle (CB-97)
  const { soloVer } = usePermisos()
  const { fincaActual, loading: fincaLoading } = useFinca()
  const [items, setItems] = useState<Item[]>([])
  const [categoriasDb, setCategoriasDb] = useState<{ id: string; nombre: string }[]>([])
  const [equipos, setEquipos] = useState<{ total: number; falla: number }>({ total: 0, falla: 0 })
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [nuevaCategoria, setNuevaCategoria] = useState(false)
  const [tab, setTab] = useState<Tab>('general')
  const [borrandoId, setBorrandoId] = useState<string | null>(null)
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null)

  // Equipos de la especie principal (por ahora una finca puede tener varias especies)
  const especie = (fincaActual?.tipo_produccion?.[0] ?? null) as EspecieFinca | null

  async function fetchInventario() {
    if (!fincaActual) return
    setLoading(true)
    const supabase = createClient()
    const [{ data }, { data: cats }, eq] = await Promise.all([
      supabase
        .from('inventario')
        .select('*, inventario_categorias(nombre, color)')
        .eq('finca_id', fincaActual.id)
        .order('nombre'),
      supabase.from('inventario_categorias').select('id, nombre').eq('finca_id', fincaActual.id).order('nombre'),
      especie
        ? supabase.from(TABLA_EQUIPOS[especie]).select('estado').eq('finca_id', fincaActual.id)
        : Promise.resolve({ data: [] as { estado: string }[] }),
    ])
    // CB-24: el huevo y el alimento se llevan en sus propias pantallas
    setItems(((data ?? []) as Item[]).filter(esDeInventario))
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
    ...categoriasDb.filter(c => !CATEGORIAS_BASE.some(b => normalizaCategoria(b) === normalizaCategoria(c.nombre))).map(c => c.nombre),
  ]
  const claveDe = (nombre: string) => `cat:${normalizaCategoria(nombre)}`
  const porCuadro = (nombre: string) => items.filter(i => categoriaDe(i) === normalizaCategoria(nombre))
  const sinCategoria = items.filter(i => !categoriaDe(i) || !cuadros.some(c => normalizaCategoria(c) === categoriaDe(i)))
  const cuadroActual = tab.startsWith('cat:') ? cuadros.find(c => claveDe(c) === tab) ?? null : null

  const itemsVista = tab === 'general' ? items : tab === 'otros' ? sinCategoria : cuadroActual ? porCuadro(cuadroActual) : []
  const bajos = itemsVista.filter(stockBajo)
  const porVencer = itemsVista.filter(venceEn30)

  const TABS: { id: Tab; label: string; icon: NombreIcono; cuantos: number }[] = [
    { id: 'general', label: 'General', icon: 'inventario', cuantos: items.length + equipos.total },
    ...cuadros.map(c => ({ id: claveDe(c), label: c, icon: ICONO_CATEGORIA[normalizaCategoria(c)] ?? 'caja' as NombreIcono, cuantos: porCuadro(c).length })),
    ...(sinCategoria.length > 0 ? [{ id: 'otros', label: 'Otros', icon: 'caja' as NombreIcono, cuantos: sinCategoria.length }] : []),
    { id: 'equipos', label: 'Equipos', icon: 'ajustes', cuantos: equipos.total },
  ]

  const puedeAgregar = tab !== 'equipos' && !soloVer
  // CB-97: sin ningún ítem ni equipo, el General es una pantalla vacía; una categoría vacía, su versión corta
  const inventarioVacio = !loading && items.length === 0 && equipos.total === 0
  const vistaVacia = !loading && tab !== 'equipos' && (tab === 'general' ? inventarioVacio : itemsVista.length === 0)
  const avisoSinPermiso = 'Avisa al Administrador o Zootecnista para que agregue el inventario'
  const categoriaSugerida = cuadroActual ?? undefined
  const nombreCategoria = (i: Item) => cuadros.find(c => normalizaCategoria(c) === categoriaDe(i)) ?? 'Otros'

  if (fincaLoading) return <PageSkeleton />

  return (
    <>
      <RegistrarInventarioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        fincaId={fincaActual?.id ?? ''}
        categoriaSugerida={categoriaSugerida}
        categoriasBase={CATEGORIAS_BASE}
        onCreated={fetchInventario}
      />
      {fincaActual && (
        <NuevaCategoriaInventarioModal open={nuevaCategoria} onClose={() => setNuevaCategoria(false)} fincaId={fincaActual.id}
          existentes={cuadros} onCreada={nombre => { setNuevaCategoria(false); fetchInventario(); setTab(claveDe(nombre)) }} />
      )}

      <div className="p-4 md:p-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl md:text-3xl font-medium text-gray-900">Gestión de Inventario</h2>
            <p className="mt-1 text-gray-500">
              {fincaActual ? `Finca: ${fincaActual.nombre} · equipos, objetos, fármacos e insumos` : 'Selecciona una finca'}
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
              frase={puedeAgregar ? 'Agrega tu primer ítem: fármacos, insumos, objetos o equipos' : avisoSinPermiso}
              boton={puedeAgregar ? { texto: 'Agregar ítem', onClick: () => setModalOpen(true) } : undefined} />
          ) : (
            <PantallaVacia corta icono={ICONO_CATEGORIA[normalizaCategoria(cuadroActual ?? '')] ?? 'caja'}
              titulo={`Aún no hay nada en ${cuadroActual ?? 'Otros'}`}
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
              {tab === 'general' ? 'Todo el inventario' : tab === 'otros' ? 'Sin categoría' : `${cuadroActual} en inventario`}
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
                    <TableHead>Mínimo</TableHead>
                    {verDinero && <TableHead>Precio unit.</TableHead>}
                    <TableHead>Vencimiento</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itemsVista.map(item => {
                    const bajo = stockBajo(item)
                    const vence = venceEn30(item)
                    return (
                      <TableRow key={item.id} className={bajo ? 'bg-red-50' : ''}>
                        <TableCell>
                          <p className="font-medium">{item.nombre}</p>
                          {item.descripcion && <p className="text-xs text-gray-400">{item.descripcion}</p>}
                        </TableCell>
                        {tab === 'general' && (
                          <TableCell><Badge variant="secondary">{nombreCategoria(item)}</Badge></TableCell>
                        )}
                        <TableCell className={`font-semibold tabular-nums ${bajo || item.cantidad_actual < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                          {Number(item.cantidad_actual).toLocaleString('es-CO', { maximumFractionDigits: 2 })} {item.unidad_medida ?? ''}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {item.cantidad_minima > 0 ? `${Number(item.cantidad_minima).toLocaleString('es-CO')} ${item.unidad_medida ?? ''}` : '—'}
                        </TableCell>
                        {verDinero && (
                          <TableCell className="text-sm">
                            {item.precio_unitario ? `$${item.precio_unitario.toLocaleString('es-CO')}` : '—'}
                          </TableCell>
                        )}
                        <TableCell className={`text-sm ${vence ? 'font-medium text-orange-600' : 'text-gray-600'}`}>
                          {item.fecha_vencimiento ? new Date(item.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CO') : '—'}
                        </TableCell>
                        <TableCell>
                          {bajo ? (
                            <Badge className="bg-red-100 text-red-700">Stock bajo</Badge>
                          ) : vence ? (
                            <Badge className="bg-orange-100 text-orange-700">Por vencer</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700">OK</Badge>
                          )}
                        </TableCell>
                        <TableCell>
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
                        </TableCell>
                      </TableRow>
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
  const [guardando, setGuardando] = useState(false)
  async function crear() {
    const n = nombre.trim()
    if (!n) { toast.error('Escribe el nombre de la categoría'); return }
    const clave = normalizaCategoria(n)
    if (CATEGORIAS_FUERA_DE_INVENTARIO.includes(clave)) { toast.error(`${n} no va en Inventario: se lleva en su propia pantalla`); return }
    if (existentes.some(e => normalizaCategoria(e) === clave)) { toast.error(`Ya hay una categoría que se llama ${n}`); return }
    setGuardando(true)
    const { error } = await createClient().from('inventario_categorias').insert({ finca_id: fincaId, nombre: n })
    setGuardando(false)
    if (error) { toast.error('No se pudo crear la categoría'); return }
    toast.success(`Categoría ${n} creada`)
    setNombre('')
    onCreada(n)
  }
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Agregar categoría</DialogTitle></DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="nombre-cat-inv">Nombre</Label>
          <Input id="nombre-cat-inv" placeholder="Ej: Desinfectantes" maxLength={40} value={nombre} onChange={e => setNombre(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); crear() } }} />
          <p className="text-xs text-gray-500">Sale como un cuadro nuevo, vacío, para agregarle sus ítems.</p>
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
