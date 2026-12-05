'use client'

import { Indicador } from '@/components/ui/indicador'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import RegistrarPesoModal from './RegistrarPesoModal'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'
import { useFinca } from '@/components/agro/FincaProvider'
import ClasificarPorPesoModal from './ClasificarPorPesoModal'
import ProgramarPesajeModal from './ProgramarPesajeModal'
import LoQueVieneGrupo from './LoQueVieneGrupo'
import { gdpEntre, gdpAcumulada, estadoPesaje, diasHasta } from '@/lib/crecimiento'
import { etapasEngordeDeFinca, siguienteEtapa } from '@/lib/cerdos'
import { useConfigCerdos } from '@/lib/useConfigCerdos'
import { useVerDinero } from '@/components/agro/RolProvider'
import { fijo } from '@/lib/numeros'

type LoteCerdos = Database['public']['Tables']['lotes_cerdos']['Row']
type PesoLote = Database['public']['Tables']['pesos_lote_cerdos']['Row']
type Mortalidad = Database['public']['Tables']['mortalidad_cerdos']['Row']
type Etapa = Database['public']['Tables']['etapas_cerdos']['Row']
type Movimiento = Database['public']['Tables']['movimientos_cerdos']['Row']

interface Props {
  loteActual: LoteCerdos
  onLoteUpdated: () => void
}

const ETAPAS_LABEL: Record<string, string> = {
  precebo: 'Precebo', levante: 'Levante', ceba: 'Ceba', finalizacion: 'Finalización', vendido: 'Vendido'
}
const TIPOS_MOV = [
  { value: 'traslado', label: 'Traslado de corral' },
  { value: 'venta', label: 'Venta' },
  { value: 'ingreso', label: 'Ingreso de animales' },
  { value: 'descarte', label: 'Descarte' },
]

export default function TabCrecimiento({ loteActual, onLoteUpdated }: Props) {
  const verDinero = useVerDinero()
  const { fincaActual } = useFinca()
  const cfg = useConfigCerdos()
  const etapasEngorde = etapasEngordeDeFinca(fincaActual?.etapas_cerdos, cfg)
  const supabase = createClient()
  const [pesos, setPesos] = useState<PesoLote[]>([])
  const [mortalidad, setMortalidad] = useState<Mortalidad[]>([])
  const [etapas, setEtapas] = useState<Etapa[]>([])
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [loading, setLoading] = useState(true)
  const [modalPeso, setModalPeso] = useState(false)
  const [pesoEditar, setPesoEditar] = useState<PesoLote | null>(null)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<string | null>(null)
  const [subTab, setSubTab] = useState<'pesos' | 'mortalidad' | 'etapas' | 'movimientos'>('pesos')
  const [modalClasificar, setModalClasificar] = useState(false)
  const [modalProgramar, setModalProgramar] = useState(false)

  // Etapa form
  // La etapa que le sigue según el sistema de la granja; si no hay, se vende (José, 23 nov 2026)
  const etapaSiguiente = siguienteEtapa(loteActual.etapa_actual, fincaActual?.etapas_cerdos)
  const formEtapaInicial = () => ({ fecha: hoyLocal(), etapa_nueva: etapaSiguiente ?? '', peso_promedio: '', corral_destino: '', corral_id: '', observaciones: '' })
  const [formEtapa, setFormEtapa] = useState(formEtapaInicial)
  // Corrales vacíos de cada etapa: el grupo pasa a la nave de su nueva etapa
  const [corralesLibres, setCorralesLibres] = useState<{ id: string; nombre: string; nave: string; uso: string | null }[]>([])
  const [savingEtapa, setSavingEtapa] = useState(false)
  // Movimiento form
  const [formMov, setFormMov] = useState({ fecha: hoyLocal(), tipo: '', cantidad: '', peso_promedio: '', destino_origen: '', precio_unitario: '', observaciones: '' })
  const [savingMov, setSavingMov] = useState(false)

  useEffect(() => {
    let vigente = true
    Promise.all([
      supabase.from('instalaciones').select('id, nombre, tipo, uso, padre_id').eq('finca_id', loteActual.finca_id).eq('especie', 'cerdos'),
      supabase.from('lotes_cerdos').select('id, instalacion_id').eq('finca_id', loteActual.finca_id).eq('estado', 'activo'),
    ]).then(([inst, lot]) => {
      if (!vigente) return
      const lugares = inst.data ?? []
      const ocupados = new Set((lot.data ?? []).filter(l => l.id !== loteActual.id).map(l => l.instalacion_id))
      setCorralesLibres(lugares.filter(c => c.tipo === 'corral' && !ocupados.has(c.id) && c.id !== loteActual.instalacion_id).map(c => {
        const nave = lugares.find(n => n.id === c.padre_id)
        return { id: c.id, nombre: c.nombre, nave: nave?.nombre ?? '', uso: nave?.uso ?? c.uso }
      }))
    })
    return () => { vigente = false }
  }, [loteActual.finca_id, loteActual.id, loteActual.instalacion_id, supabase])

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const [p, m, et, mv] = await Promise.all([
      supabase.from('pesos_lote_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha', { ascending: false }).limit(30),
      supabase.from('mortalidad_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha', { ascending: false }),
      supabase.from('etapas_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha', { ascending: false }),
      supabase.from('movimientos_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha', { ascending: false }),
    ])
    setPesos(p.data ?? [])
    setMortalidad(m.data ?? [])
    setEtapas(et.data ?? [])
    setMovimientos(mv.data ?? [])
    setLoading(false)
  }, [loteActual.id, supabase])

  useEffect(() => { fetchAll() }, [fetchAll])

  // KPIs
  const ultimoPeso = pesos[0]
  const primerPeso = pesos[pesos.length - 1]
  const gananciaTotal = ultimoPeso && primerPeso ? (ultimoPeso.peso_promedio - (loteActual.peso_promedio_inicial ?? primerPeso.peso_promedio)) : null
  // Ganancia diaria de peso: lo que engorda cada animal por día
  const pesajesOrdenados = [...pesos].map(x => ({ fecha: x.fecha, peso_promedio: Number(x.peso_promedio) }))
  const gdpTotal = gdpAcumulada(pesajesOrdenados, loteActual.peso_promedio_inicial, loteActual.fecha_ingreso)
  const gdpUltimo = pesos.length >= 2
    ? gdpEntre(
        { fecha: pesos[1].fecha, peso_promedio: Number(pesos[1].peso_promedio) },
        { fecha: pesos[0].fecha, peso_promedio: Number(pesos[0].peso_promedio) },
      )
    : null
  const situacionPesaje = estadoPesaje(loteActual.proximo_pesaje)
  const diasParaPesaje = loteActual.proximo_pesaje ? diasHasta(loteActual.proximo_pesaje) : null
  const mortAcum = mortalidad.reduce((s, m) => s + m.cantidad, 0)
  const mortPct = loteActual.numero_animales > 0 ? ((mortAcum / loteActual.numero_animales) * 100).toFixed(1) : '0.0'

  function fmt(d: string) {
    return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  /** Los pesajes se pueden corregir y borrar: un dato mal tomado desvía toda la curva. */
  async function eliminarPeso(peso: PesoLote) {
    if (confirmandoEliminar !== peso.id) { setConfirmandoEliminar(peso.id); return }
    setConfirmandoEliminar(null)
    const { error } = await supabase.from('pesos_lote_cerdos').delete().eq('id', peso.id)
    if (error) { toast.error('Error al eliminar el pesaje'); return }
    toast.success('Pesaje eliminado')
    fetchAll()
  }

  async function saveEtapa(e: React.FormEvent) {
    e.preventDefault()
    if (!formEtapa.etapa_nueva) { toast.error('Selecciona la nueva etapa'); return }
    const corral = corralesLibres.find(c => c.id === formEtapa.corral_id) ?? null
    setSavingEtapa(true)
    const { error } = await supabase.from('etapas_cerdos').insert({
      lote_id: loteActual.id, finca_id: loteActual.finca_id,
      fecha: formEtapa.fecha, etapa_anterior: loteActual.etapa_actual, etapa_nueva: formEtapa.etapa_nueva,
      peso_promedio: formEtapa.peso_promedio ? Number(formEtapa.peso_promedio) : null,
      numero_animales: loteActual.animales_actuales,
      corral_destino: corral ? `${corral.nave ? `${corral.nave} · ` : ''}${corral.nombre}` : formEtapa.corral_destino || null, observaciones: formEtapa.observaciones || null,
    })
    if (!error) {
      // Con el corral elegido, el grupo queda en la nave de su nueva etapa
      await supabase.from('lotes_cerdos').update({
        etapa_actual: formEtapa.etapa_nueva, proximo_cambio_etapa: null,
        ...(corral ? { instalacion_id: corral.id, corral: corral.nombre } : {}),
      }).eq('id', loteActual.id)
    }
    setSavingEtapa(false)
    if (error) { toast.error('Error'); return }
    toast.success('Cambio de etapa registrado')
    setFormEtapa(formEtapaInicial())
    fetchAll(); onLoteUpdated()
  }

  async function saveMovimiento(e: React.FormEvent) {
    e.preventDefault()
    if (!formMov.tipo || !formMov.cantidad) { toast.error('Tipo y cantidad son requeridos'); return }
    setSavingMov(true)
    const cant = Number(formMov.cantidad)
    const pu = formMov.precio_unitario ? Number(formMov.precio_unitario) : null
    const { error } = await supabase.from('movimientos_cerdos').insert({
      lote_id: loteActual.id, finca_id: loteActual.finca_id, fecha: formMov.fecha,
      tipo: formMov.tipo, cantidad: cant,
      peso_promedio: formMov.peso_promedio ? Number(formMov.peso_promedio) : null,
      destino_origen: formMov.destino_origen || null,
      precio_unitario: pu, valor_total: pu ? pu * cant : null,
      observaciones: formMov.observaciones || null,
    })
    if (!error) {
      const delta = formMov.tipo === 'ingreso' ? cant : -cant
      await supabase.from('lotes_cerdos').update({ animales_actuales: Math.max(0, loteActual.animales_actuales + delta) }).eq('id', loteActual.id)
    }
    setSavingMov(false)
    if (error) { toast.error('Error'); return }
    toast.success('Movimiento registrado')
    setFormMov({ fecha: hoyLocal(), tipo: '', cantidad: '', peso_promedio: '', destino_origen: '', precio_unitario: '', observaciones: '' })
    fetchAll(); onLoteUpdated()
  }

  const subTabs = [
    { id: 'pesos' as const, label: 'Pesajes', count: pesos.length },
    { id: 'mortalidad' as const, label: 'Mortalidad', count: mortalidad.length },
    { id: 'etapas' as const, label: 'Etapas', count: etapas.length },
    { id: 'movimientos' as const, label: 'Movimientos', count: movimientos.length },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-800">Producción y Crecimiento</h2>
        <div className="flex flex-wrap items-center gap-2">
          {/* Separar por tamaño solo tiene sentido si quedan animales que repartir */}
          {loteActual.sistema !== 'cria' && loteActual.animales_actuales > 1 && (
            <Button variant="outline" className="text-sm" onClick={() => setModalClasificar(true)}>
              <Ic n="bascula" /> Clasificar por peso
            </Button>
          )}
          {subTab === 'pesos' && (
            <>
              <Button variant="outline" className="text-sm" onClick={() => setModalProgramar(true)}>
                <Ic n="calendario" /> Programar pesajes
              </Button>
              <Button onClick={() => { setPesoEditar(null); setModalPeso(true) }} className="bg-orange-600 hover:bg-orange-700 text-white text-sm">+ Registrar pesaje</Button>
            </>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Indicador tono="blue" icono="bascula" etiqueta="Peso promedio" valor={ultimoPeso ? `${fijo(ultimoPeso.peso_promedio, 1)} kg` : '—'} detalle={ultimoPeso ? fmt(ultimoPeso.fecha) : 'Sin pesajes'} />
        <Indicador
          tono="green" icono="tendencia" etiqueta="Ganancia diaria"
          valor={gdpTotal !== null ? `${fijo(gdpTotal, 3)} kg` : '—'}
          detalle={
            gdpUltimo !== null
              ? `Entre los dos últimos pesajes: ${fijo(gdpUltimo, 3)} kg/día`
              : gananciaTotal !== null ? `${fijo(gananciaTotal, 1)} kg ganados en total` : 'Hacen falta dos pesajes'
          }
        />
        <Indicador
          tono={situacionPesaje === 'vencido' ? 'red' : situacionPesaje === 'hoy' || situacionPesaje === 'pronto' ? 'amber' : 'gray'}
          icono="calendario" etiqueta="Próximo pesaje"
          valor={loteActual.proximo_pesaje ? fmt(loteActual.proximo_pesaje) : 'Sin programar'}
          detalle={
            situacionPesaje === 'vencido' ? `Atrasado ${Math.abs(diasParaPesaje ?? 0)} día${Math.abs(diasParaPesaje ?? 0) === 1 ? '' : 's'}`
              : situacionPesaje === 'hoy' ? 'Toca hoy'
              : situacionPesaje === 'sin_programar' ? 'Programa cada cuánto se pesa'
              : `Faltan ${diasParaPesaje} día${diasParaPesaje === 1 ? '' : 's'}`
          }
        />
        <Indicador tono="orange" icono="ciclo" compacto etiqueta="Etapa actual" valor={ETAPAS_LABEL[loteActual.etapa_actual] ?? loteActual.etapa_actual} detalle={<>{loteActual.animales_actuales} animales</>} />
        <Indicador tono="gray" icono="muerte" etiqueta="Mortalidad acum." valor={mortAcum} detalle={<>{mortPct}% del lote inicial</>} />
      </div>

      {/* Lo que viene: proyección del peso y cambio de etapa (lib/engordeCerdos) */}
      <LoQueVieneGrupo lote={loteActual} pesos={pesos} cfg={cfg} onCambio={onLoteUpdated} />

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-x-2 border-b border-gray-200 pb-0">
        {subTabs.map(t => (
          <button key={t.id} onClick={() => setSubTab(t.id)}
            className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${subTab === t.id ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
            {t.count > 0 && <span className="ml-1 bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">{t.count}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            {subTab === 'pesos' && (
              pesos.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-4xl mb-2"><Ic n="bascula" /></p>
                  <p className="text-gray-600 font-medium">Sin pesajes registrados</p>
                  <Button onClick={() => { setPesoEditar(null); setModalPeso(true) }} className="mt-4 bg-orange-600 hover:bg-orange-700 text-white">+ Registrar pesaje</Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead className="text-right">Peso prom. (kg)</TableHead>
                        <TableHead className="text-right">Mín</TableHead>
                        <TableHead className="text-right">Máx</TableHead>
                        <TableHead className="text-right">Ganancia diaria</TableHead>
                        <TableHead className="text-right">Variación</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pesos.map((p, idx) => {
                        const variacion = p.peso_minimo && p.peso_maximo ? (((p.peso_maximo - p.peso_minimo) / p.peso_promedio) * 100).toFixed(1) : null
                        const prevPeso = pesos[idx + 1]
                        const ganancia = prevPeso ? (p.peso_promedio - prevPeso.peso_promedio).toFixed(2) : null
                        // Lo que ganó por día desde el pesaje anterior
                        const gdp = prevPeso
                          ? gdpEntre(
                              { fecha: prevPeso.fecha, peso_promedio: Number(prevPeso.peso_promedio) },
                              { fecha: p.fecha, peso_promedio: Number(p.peso_promedio) },
                            )
                          : null
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium text-sm">{fmt(p.fecha)}</TableCell>
                            <TableCell className="text-right font-semibold">{fijo(p.peso_promedio, 2)}</TableCell>
                            <TableCell className="text-right text-sm text-gray-500">{fijo(p.peso_minimo, 1) ?? '—'}</TableCell>
                            <TableCell className="text-right text-sm text-gray-500">{fijo(p.peso_maximo, 1) ?? '—'}</TableCell>
                            <TableCell className="text-right text-sm">
                              {gdp != null ? (
                                <>
                                  <span className={gdp > 0 ? 'font-medium text-green-700' : 'font-medium text-red-600'}>
                                    {fijo(gdp, 3)} kg/día
                                  </span>
                                  {ganancia && <span className="block text-[0.6875rem] text-gray-400">{ganancia} kg desde el anterior</span>}
                                </>
                              ) : <span className="text-gray-400">Primer pesaje</span>}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {variacion ? <span className={Number(variacion) < 20 ? 'text-green-600' : 'text-amber-600'}>{variacion}%</span> : '—'}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">{p.metodo === 'bascula_dinamica' ? 'Báscula' : 'Manual'}</TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" onClick={() => { setPesoEditar(p); setModalPeso(true) }}><Ic n="editar" /></Button>
                                <Button
                                  size="sm" variant="ghost"
                                  className={confirmandoEliminar === p.id ? 'h-7 px-2 text-xs text-white bg-red-600 hover:bg-red-700' : 'h-7 px-2 text-xs text-red-600'}
                                  onClick={() => eliminarPeso(p)}
                                >
                                  {confirmandoEliminar === p.id ? '¿Confirmar?' : <Ic n="borrar" />}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )
            )}

            {subTab === 'mortalidad' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2 text-sm">
                  <div className="flex items-center gap-4">
                    <span className="text-gray-500">Total de muertes registradas:</span>
                    <span className="font-semibold text-red-700">{mortAcum.toLocaleString('es-CO')} animales</span>
                    <span className="text-gray-400 text-xs">{mortPct}% del lote inicial</span>
                  </div>
                  <span className="text-xs text-gray-400">Se registra en la pestaña Diario, con &quot;+ Registrar día&quot;</span>
                </div>
                {mortalidad.length === 0 ? (
                  <p className="text-center text-gray-400 py-6">Sin registros de mortalidad</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                        <TableHead>Causa</TableHead>
                        <TableHead className="text-right">Peso (kg)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mortalidad.map(m => (
                        <TableRow key={m.id}>
                          <TableCell className="text-sm">{fmt(m.fecha)}</TableCell>
                          <TableCell className="text-right"><Badge variant="destructive">{m.cantidad}</Badge></TableCell>
                          <TableCell className="text-sm">{m.causa ?? '—'}</TableCell>
                          <TableCell className="text-right text-sm text-gray-500">
                            {m.peso_estimado != null ? Number(m.peso_estimado).toFixed(1) : '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}

            {subTab === 'etapas' && (
              <div className="p-4 space-y-4">
                <form onSubmit={saveEtapa} className="grid grid-cols-2 gap-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <div className="space-y-1">
                    <Label className="text-xs">Fecha</Label>
                    <Input type="date" value={formEtapa.fecha} onChange={e => setFormEtapa(p => ({ ...p, fecha: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Nueva etapa *</Label>
                    <Select value={formEtapa.etapa_nueva} onValueChange={v => setFormEtapa(p => ({ ...p, etapa_nueva: v ?? '', corral_id: '' }))}
                      items={{ ...Object.fromEntries(etapasEngorde.map(e => [e.value, e.label])), vendido: 'Vendido' }}>
                      <SelectTrigger><SelectValue placeholder="Seleccionar etapa..." /></SelectTrigger>
                      <SelectContent>
                        {/* Solo las etapas que maneja la finca, más el cierre del lote */}
                        {etapasEngorde.filter(e => e.value !== loteActual.etapa_actual).map(e => (
                          <SelectItem key={e.value} value={e.value}><Ic n="cerdo" /> {e.label}</SelectItem>
                        ))}
                        <SelectItem value="vendido"><Ic n="dinero" /> Vendido</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Peso prom. al pasar (kg)</Label>
                    <Input type="number" step="0.1" value={formEtapa.peso_promedio} onChange={e => setFormEtapa(p => ({ ...p, peso_promedio: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Corral al que pasa</Label>
                    {formEtapa.etapa_nueva && formEtapa.etapa_nueva !== 'vendido' && corralesLibres.some(c => c.uso === formEtapa.etapa_nueva) ? (
                      <select value={formEtapa.corral_id} onChange={e => setFormEtapa(p => ({ ...p, corral_id: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                        <option value="">Se queda donde está</option>
                        {corralesLibres.filter(c => c.uso === formEtapa.etapa_nueva).map(c => (
                          <option key={c.id} value={c.id}>{c.nave ? `${c.nave} · ` : ''}{c.nombre}</option>
                        ))}
                      </select>
                    ) : (
                      <Input placeholder={formEtapa.etapa_nueva && formEtapa.etapa_nueva !== 'vendido' ? 'No hay corrales vacíos de esa etapa' : 'Ej: Corral B-2'}
                        value={formEtapa.corral_destino} onChange={e => setFormEtapa(p => ({ ...p, corral_destino: e.target.value }))} />
                    )}
                  </div>
                  <p className="col-span-2 -mt-1 text-xs text-gray-500">
                    {etapaSiguiente
                      ? `Según el sistema de la granja, después de ${loteActual.etapa_actual} sigue ${etapaSiguiente}: el grupo pasa a un corral de esa nave.`
                      : `Con ${loteActual.etapa_actual} termina el sistema de la granja: lo que sigue es la venta.`}
                  </p>
                  <div className="col-span-2 flex gap-3">
                    <Input placeholder="Observaciones..." value={formEtapa.observaciones} onChange={e => setFormEtapa(p => ({ ...p, observaciones: e.target.value }))} />
                    <Button type="submit" disabled={savingEtapa} className="shrink-0 bg-orange-600 hover:bg-orange-700 text-white">
                      {savingEtapa ? '...' : 'Cambiar etapa'}
                    </Button>
                  </div>
                </form>
                {etapas.length === 0 ? (
                  <p className="text-center text-gray-400 py-4">Sin cambios de etapa registrados</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>Fecha</TableHead><TableHead>Etapa anterior</TableHead><TableHead>Etapa nueva</TableHead><TableHead className="text-right">Peso (kg)</TableHead><TableHead>Corral</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {etapas.map(e => (
                        <TableRow key={e.id}>
                          <TableCell className="text-sm">{fmt(e.fecha)}</TableCell>
                          <TableCell className="text-sm text-gray-500">{e.etapa_anterior ? ETAPAS_LABEL[e.etapa_anterior] : '—'}</TableCell>
                          <TableCell className="text-sm font-medium">{ETAPAS_LABEL[e.etapa_nueva] ?? e.etapa_nueva}</TableCell>
                          <TableCell className="text-right text-sm">{fijo(e.peso_promedio, 1) ?? '—'}</TableCell>
                          <TableCell className="text-sm text-gray-500">{e.corral_destino ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}

            {subTab === 'movimientos' && (
              <div className="p-4 space-y-4">
                <form onSubmit={saveMovimiento} className="grid grid-cols-2 md:grid-cols-3 gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="space-y-1">
                    <Label className="text-xs">Fecha</Label>
                    <Input type="date" value={formMov.fecha} onChange={e => setFormMov(p => ({ ...p, fecha: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Tipo *</Label>
                    <Select value={formMov.tipo} onValueChange={v => setFormMov(p => ({ ...p, tipo: v ?? '' }))}>
                      <SelectTrigger><SelectValue placeholder="Tipo..." /></SelectTrigger>
                      <SelectContent>{TIPOS_MOV.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Cantidad *</Label>
                    <Input type="number" min="1" value={formMov.cantidad} onChange={e => setFormMov(p => ({ ...p, cantidad: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Peso prom. (kg)</Label>
                    <Input type="number" step="0.1" value={formMov.peso_promedio} onChange={e => setFormMov(p => ({ ...p, peso_promedio: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Destino / Origen</Label>
                    <Input placeholder="A dónde / de dónde" value={formMov.destino_origen} onChange={e => setFormMov(p => ({ ...p, destino_origen: e.target.value }))} />
                  </div>
                  {verDinero && (
                    <div className="space-y-1">
                      <Label className="text-xs">Precio unit. (COP)</Label>
                      <Input type="number" min="0" value={formMov.precio_unitario} onChange={e => setFormMov(p => ({ ...p, precio_unitario: e.target.value }))} />
                    </div>
                  )}
                  <div className="col-span-2 md:col-span-2 flex gap-3">
                    <Input placeholder="Observaciones..." value={formMov.observaciones} onChange={e => setFormMov(p => ({ ...p, observaciones: e.target.value }))} />
                    <Button type="submit" disabled={savingMov} className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white">{savingMov ? '...' : 'Registrar'}</Button>
                  </div>
                </form>
                {movimientos.length === 0 ? (
                  <p className="text-center text-gray-400 py-4">Sin movimientos registrados</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow><TableHead>Fecha</TableHead><TableHead>Tipo</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Peso prom.</TableHead><TableHead>Destino/Origen</TableHead><TableHead className="text-right">Valor</TableHead></TableRow>
                      </TableHeader>
                      <TableBody>
                        {movimientos.map(m => (
                          <TableRow key={m.id}>
                            <TableCell className="text-sm">{fmt(m.fecha)}</TableCell>
                            <TableCell className="text-sm">{TIPOS_MOV.find(t => t.value === m.tipo)?.label ?? m.tipo}</TableCell>
                            <TableCell className="text-right text-sm">{m.cantidad}</TableCell>
                            <TableCell className="text-right text-sm">{fijo(m.peso_promedio, 1) ?? '—'}</TableCell>
                            <TableCell className="text-sm text-gray-500">{m.destino_origen ?? '—'}</TableCell>
                            <TableCell className="text-right text-sm font-medium">{m.valor_total ? Number(m.valor_total).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }) : '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <RegistrarPesoModal
        open={modalPeso}
        onClose={() => { setModalPeso(false); setPesoEditar(null) }}
        loteId={loteActual.id}
        fincaId={loteActual.finca_id}
        animalesActuales={loteActual.animales_actuales}
        pesoExistente={pesoEditar}
        onCreated={fetchAll}
      />
      <ProgramarPesajeModal
        open={modalProgramar}
        onClose={() => setModalProgramar(false)}
        lote={loteActual}
        tabla="lotes_cerdos"
        ultimoPesaje={ultimoPeso?.fecha ?? null}
        onGuardado={() => { fetchAll(); onLoteUpdated() }}
      />

      <ClasificarPorPesoModal
        open={modalClasificar}
        onClose={() => setModalClasificar(false)}
        lote={loteActual}
        onCreated={() => { fetchAll(); onLoteUpdated() }}
      />

    </div>
  )
}
