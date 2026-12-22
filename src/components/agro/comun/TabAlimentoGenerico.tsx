'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRol } from '@/components/agro/RolProvider'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { avisoCostoVinculado } from '@/lib/eliminarConAviso'
import CrearTipoAlimentoGenericoModal, { type TipoAlimentoGenerico } from './CrearTipoAlimentoGenericoModal'
import EditarRequerimientosGenericoModal, { type RequerimientoGenerico } from './EditarRequerimientosGenericoModal'
import RegistrarConsumoGenericoModal from './RegistrarConsumoGenericoModal'
import InventarioAlimentoGenerico from './InventarioAlimentoGenerico'
import HorariosAlimentacionGenerico from './HorariosAlimentacionGenerico'
import { dbGenerico, type ConfigEspecie } from '@/lib/especiesConfig'
import { hoyLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'
import { fijo } from '@/lib/numeros'
import PantallaVacia from './PantallaVacia'
import { Indicador } from '@/components/ui/indicador'
import { Panel, HojaFecha, PorMes } from '@/components/agro/alimento/aves/PanelAlimento'
import { BOTON_FRANJA, BOTON_FRANJA_2 } from '@/components/ui/widgets/FranjaSeccion'
import { tomarRegistro } from '@/lib/atajos'

interface LoteMinimo {
  id: string
  finca_id: string
  nombre: string
}

interface Props {
  lotes: LoteMinimo[]
  config: ConfigEspecie
  /** La cabeza de la página (la franja), que aquí se llena con los botones */
  cabeza?: (acciones: ReactNode) => ReactNode
}

type SubTab = 'alimento' | 'inventario' | 'balance'

interface RegistroConsumo {
  id: string
  fecha: string
  alimento_kg: number
  tipo_alimento_id: string | null
}

function cop(n: number) {
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
}

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Nutrientes que se comparan entre lo que pide la dieta y lo que trae el alimento. */
const NUTRIENTES = [
  { key: 'proteina', label: 'Proteína bruta', pctAlimento: 'proteina_bruta_pct', pctRequerido: 'proteina_pct', unidad: '%' },
  { key: 'lisina', label: 'Lisina', pctAlimento: 'lisina_pct', pctRequerido: 'lisina_pct', unidad: '%' },
  { key: 'calcio', label: 'Calcio', pctAlimento: 'calcio_pct', pctRequerido: 'calcio_pct', unidad: '%' },
  { key: 'fosforo', label: 'Fósforo', pctAlimento: 'fosforo_pct', pctRequerido: 'fosforo_pct', unidad: '%' },
  { key: 'energia', label: 'Energía', pctAlimento: 'energia_kcal_kg', pctRequerido: 'energia_kcal_kg', unidad: 'kcal/kg' },
] as const

export default function TabAlimentoGenerico({ lotes, config, cabeza }: Props) {
  const supabase = createClient()
  const rol = useRol()
  const puedeVerCostos = rol !== 'trabajador'
  const [subTab, setSubTab] = useState<SubTab>('alimento')
  const [loteId, setLoteId] = useState(lotes[0]?.id ?? '')
  const [tipos, setTipos] = useState<TipoAlimentoGenerico[]>([])
  const [consumos, setConsumos] = useState<RegistroConsumo[]>([])
  const [requerimientosHistorial, setRequerimientosHistorial] = useState<RequerimientoGenerico[]>([])
  const [alimentoActivo, setAlimentoActivo] = useState<{ alimento_activo_id: string | null; consumo_activo_kg: number | null } | null>(null)
  const [animalesActuales, setAnimalesActuales] = useState(0)
  // Etapa del lote: de ella depende qué alimento le corresponde
  const [etapaLote, setEtapaLote] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalTipo, setModalTipo] = useState(false)
  const [tipoEditar, setTipoEditar] = useState<TipoAlimentoGenerico | null>(null)
  const [modalRequerimientos, setModalRequerimientos] = useState(false)
  const [modalConsumo, setModalConsumo] = useState(false)
  const [pideEntrada, setPideEntrada] = useState(false)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<string | null>(null)

  const lote = lotes.find(l => l.id === loteId) ?? lotes[0] ?? null

  const fetchAll = useCallback(async () => {
    if (!lote) { setLoading(false); return }
    setLoading(true)
    const db = dbGenerico(supabase)
    const [tiposRes, consumosRes, reqRes, loteRes] = await Promise.all([
      db.from(config.tablas.tiposAlimento).select('*').eq('finca_id', lote.finca_id).order('nombre'),
      db.from(config.tablas.registroDiario).select('id, fecha, alimento_kg, tipo_alimento_id')
        .eq('lote_id', lote.id).gt('alimento_kg', 0).order('fecha', { ascending: false }).limit(30),
      db.from(config.tablas.requerimientos).select('*').eq('lote_id', lote.id).order('vigente_desde', { ascending: false }),
      db.from(config.tablas.lotes).select('*').eq('id', lote.id).single(),
    ])
    setTipos((tiposRes.data ?? []) as TipoAlimentoGenerico[])
    setConsumos((consumosRes.data ?? []) as RegistroConsumo[])
    setRequerimientosHistorial((reqRes.data ?? []) as RequerimientoGenerico[])
    const loteData = (loteRes.data ?? null) as Record<string, unknown> | null
    setAlimentoActivo(loteData ? {
      alimento_activo_id: (loteData.alimento_activo_id as string | null) ?? null,
      consumo_activo_kg: (loteData.consumo_activo_kg as number | null) ?? null,
    } : null)
    setAnimalesActuales(Number(loteData?.[config.campoActuales] ?? 0))
    setEtapaLote((loteData?.etapa_actual as string | null) ?? null)
    setLoading(false)
  }, [lote, supabase, config])

  useEffect(() => { fetchAll() }, [fetchAll])

  // Resumen → «Entrada de alimento»
  useEffect(() => {
    if (loading || !tomarRegistro('entrada')) return
    if (!tipos.some(t => t.activo)) { toast.info('Primero registra un alimento'); return }
    setSubTab('inventario'); setPideEntrada(true)
  }, [loading, tipos])

  async function toggleActivo(tipo: TipoAlimentoGenerico) {
    const { error } = await dbGenerico(supabase).from(config.tablas.tiposAlimento).update({ activo: !tipo.activo }).eq('id', tipo.id)
    if (error) { toast.error('Error al actualizar el alimento'); return }
    toast.success(tipo.activo ? 'Alimento desactivado' : 'Alimento reactivado')
    fetchAll()
  }

  async function eliminarTipo(tipo: TipoAlimentoGenerico) {
    if (confirmandoEliminar !== tipo.id) {
      setConfirmandoEliminar(tipo.id)
      const aviso = await avisoCostoVinculado(dbGenerico(supabase), 'tipo_alimento_id', tipo.id, config.tablas.costos)
      if (aviso) toast.warning(aviso)
      return
    }
    setConfirmandoEliminar(null)
    const { error } = await dbGenerico(supabase).from(config.tablas.tiposAlimento).delete().eq('id', tipo.id)
    if (error) { toast.error('Error al eliminar el alimento'); return }
    toast.success(`Alimento "${tipo.nombre}" eliminado`)
    fetchAll()
  }

  /** Quitar un consumo también recalcula el alimento activo del lote. */
  async function quitarConsumo(registro: RegistroConsumo) {
    const db = dbGenerico(supabase)
    const { error } = await db.from(config.tablas.registroDiario)
      .update({ alimento_kg: 0, tipo_alimento_id: null }).eq('id', registro.id)
    if (error) { toast.error('Error al quitar el consumo'); return }

    if (lote) {
      const { data: ultimo } = await db.from(config.tablas.registroDiario)
        .select('tipo_alimento_id, alimento_kg').eq('lote_id', lote.id).gt('alimento_kg', 0)
        .order('fecha', { ascending: false }).limit(1).maybeSingle()
      await db.from(config.tablas.lotes).update({
        alimento_activo_id: ultimo?.tipo_alimento_id ?? null,
        consumo_activo_kg: ultimo ? Number(ultimo.alimento_kg) : null,
      }).eq('id', lote.id)
    }

    toast.success('Consumo eliminado')
    fetchAll()
  }

  if (lotes.length === 0) {
    return <>{cabeza?.(null)}<PantallaVacia icono="alimento" titulo={`No hay lotes de ${config.label.toLowerCase()} activos`} /></>
  }

  if (loading) return <div className="space-y-3">{cabeza?.(null)}{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>

  const nutri = config.nutricion
  const tiposActivos = tipos.filter(t => t.activo)
  const hoyStr = hoyLocal()
  const requerimientos = requerimientosHistorial.find(r => r.vigente_desde <= hoyStr) ?? null
  const tipoActual = tipos.find(t => t.id === alimentoActivo?.alimento_activo_id) ?? null
  const alimentoKgHoy = alimentoActivo?.consumo_activo_kg != null ? Number(alimentoActivo.consumo_activo_kg) : 0

  const pesoBulto = tipoActual?.peso_bulto_kg ?? 40
  const bultosHoy = alimentoKgHoy / pesoBulto
  const costoHoy = tipoActual?.precio_bulto ? bultosHoy * tipoActual.precio_bulto : null

  // Consumo real por animal, en la unidad que usa la especie
  const consumoPorAnimalKg = animalesActuales > 0 ? alimentoKgHoy / animalesActuales : 0
  const consumoPorAnimal = nutri.unidadConsumo === 'g' ? consumoPorAnimalKg * 1000 : consumoPorAnimalKg
  const consumoObjetivo = requerimientos ? Number(requerimientos[nutri.campoConsumo] ?? 0) : 0
  const cumplimientoConsumo = consumoObjetivo > 0 ? (consumoPorAnimal / consumoObjetivo) * 100 : null

  const subTabItems: { id: SubTab; label: string }[] = [
    { id: 'alimento', label: 'Alimentos' },
    { id: 'inventario', label: 'Bodega y entradas' },
    { id: 'balance', label: 'Balance' },
  ]

  const categoriaLabel = Object.fromEntries(nutri.categoriasAlimento.map(c => [c.value, c.label]))

  const numero = (n: number, d = 1) => n.toLocaleString('es-CO', { maximumFractionDigits: d })
  const boton = 'flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-tinta'
  const datosTipo = (t: TipoAlimentoGenerico) => [
    t.proteina_bruta_pct != null && { t: 'Proteína', v: `${numero(Number(t.proteina_bruta_pct))} %` },
    { t: 'Bulto', v: `${numero(Number(t.peso_bulto_kg ?? 40))} kg` },
    puedeVerCostos && t.precio_bulto && { t: 'Precio', v: cop(t.precio_bulto) },
    t.cantidad_entrada && t.fecha_entrada && { t: 'Última entrada', v: `${numero(t.cantidad_entrada)} bultos` },
  ].filter((x): x is { t: string; v: string } => !!x)

  return (
    <div className="space-y-4">
      {cabeza?.(<>
        <Button onClick={() => setModalConsumo(true)} disabled={tiposActivos.length === 0} className={BOTON_FRANJA}><Ic n="mas" /> Consumo</Button>
        <Button onClick={() => { setSubTab('inventario'); setPideEntrada(true) }} disabled={tiposActivos.length === 0} className={BOTON_FRANJA_2}><Ic n="mas" /> Entrada</Button>
        <Button onClick={() => { setTipoEditar(null); setModalTipo(true) }} className={BOTON_FRANJA_2}><Ic n="mas" /> Alimento</Button>
      </>)}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="superficie flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
          {subTabItems.map(item => (
            <button key={item.id} type="button" onClick={() => setSubTab(item.id)}
              className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors', subTab === item.id ? 'bg-monte text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-tinta')}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-gray-500">
            Lote
            <select className="h-9 rounded-full border border-gray-200 bg-white px-3 text-sm text-tinta" value={loteId || lote?.id} onChange={e => setLoteId(e.target.value)}>
              {lotes.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          {subTab === 'balance' && <Button variant="outline" className="rounded-full text-sm" onClick={() => setModalRequerimientos(true)}><Ic n="meta" /> Requerimientos</Button>}
        </div>
      </div>

      {subTab === 'alimento' && (
        <>
          {tipos.length === 0 ? (
            <PantallaVacia icono="alimento" titulo="Aún no hay alimento registrado" />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {tipos.map((t, i) => (
                <article key={t.id} style={{ animationDelay: `${i * 60}ms` }} className={cn('superficie entra-en-fila flex flex-col rounded-3xl p-5 md:p-6', !t.activo && 'opacity-60')}>
                  <div className="flex items-start gap-3">
                    <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-monte text-yema-400"><Ic n="alimento" className="size-6" /></span>
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words text-lg font-bold leading-tight text-tinta">{t.nombre}</h2>
                      <p className="text-sm text-gray-500">
                        {[t.marca && t.marca !== t.nombre ? t.marca : null, t.tipo_alimento_categoria ? categoriaLabel[t.tipo_alimento_categoria] ?? t.tipo_alimento_categoria : null, t.activo ? null : 'Desactivado'].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
                    {datosTipo(t).map(d => (
                      <div key={d.t} className="flex flex-col-reverse">
                        <dt className="text-xs text-gray-500">{d.t}</dt>
                        <dd className="font-heading text-xl font-bold text-tinta tabular-nums">{d.v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto flex justify-end gap-1 pt-3">
                    <button type="button" title="Editar" aria-label={`Editar ${t.nombre}`} className={boton} onClick={() => { setTipoEditar(t); setModalTipo(true) }}><Ic n="editar" /></button>
                    <button type="button" title={t.activo ? 'Desactivar' : 'Reactivar'} aria-label={`${t.activo ? 'Desactivar' : 'Reactivar'} ${t.nombre}`} className={boton} onClick={() => toggleActivo(t)}><Ic n={t.activo ? 'prohibido' : 'ciclo'} /></button>
                    <button type="button" aria-label={`Eliminar ${t.nombre}`} onClick={() => eliminarTipo(t)}
                      className={confirmandoEliminar === t.id ? 'h-9 rounded-full bg-red-600 px-3 text-xs font-semibold text-white' : cn(boton, 'hover:bg-red-50 hover:text-red-600')}>
                      {confirmandoEliminar === t.id ? '¿Confirmar?' : <Ic n="borrar" />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {lote && <HorariosAlimentacionGenerico loteId={lote.id} fincaId={lote.finca_id} config={config} onConsumoCambiado={fetchAll} />}
        </>
      )}

      {subTab === 'inventario' && (
        <InventarioAlimentoGenerico
          loteId={lote.id}
          fincaId={lote.finca_id}
          config={config}
          tiposAlimento={tiposActivos}
          alimentoActivoId={alimentoActivo?.alimento_activo_id ?? null}
          consumoDiarioKg={Number(alimentoActivo?.consumo_activo_kg ?? 0)}
          puedeVerCostos={puedeVerCostos}
          pideEntrada={pideEntrada}
          onEntradaAbierta={() => setPideEntrada(false)}
        />
      )}

      {subTab === 'balance' && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
            <Indicador tono="green" icono="alimento" etiqueta="Comen" valor={<span className="text-xl">{tipoActual?.nombre ?? 'Sin alimento'}</span>} detalle={tipoActual ? `Bulto de ${numero(pesoBulto)} kg` : undefined} />
            <Indicador tono="green" icono="bascula" etiqueta={`Consumo por ${config.animalSingular}`}
              valor={consumoPorAnimal > 0 ? `${fijo(consumoPorAnimal, nutri.unidadConsumo === 'g' ? 0 : 2)} ${nutri.unidadConsumo}` : '—'}
              detalle={consumoObjetivo > 0 ? `Objetivo ${numero(consumoObjetivo, 2)} ${nutri.unidadConsumo}${cumplimientoConsumo != null && consumoPorAnimal > 0 ? ` · ${fijo(cumplimientoConsumo, 0)} %` : ''}` : 'Sin objetivo'} />
            <Indicador tono="amber" icono="caja" etiqueta="Bultos al día" valor={alimentoKgHoy > 0 ? fijo(bultosHoy, 2) : '—'}
              detalle={alimentoKgHoy > 0 ? `${numero(alimentoKgHoy)} kg${puedeVerCostos && costoHoy ? ` · ${cop(costoHoy)}` : ''}` : 'Sin consumo registrado'} />
          </div>

          <Panel icono="bascula" titulo="Balance del día" info="Lo que pide la dieta de la etapa frente a lo que trae el alimento."
            detalle={requerimientos ? `Requerimiento desde ${fmt(requerimientos.vigente_desde)}${requerimientos[nutri.campoEtapa] ? ` · ${String(requerimientos[nutri.campoEtapa])}` : ''}` : 'Sin requerimientos configurados'}>
            <ul className="divide-y divide-gray-100">
              {NUTRIENTES.map(n => {
                const requerido = requerimientos ? Number(requerimientos[n.pctRequerido] ?? 0) : 0
                const aporta = tipoActual ? Number(tipoActual[n.pctAlimento as keyof TipoAlimentoGenerico] ?? 0) : null
                const dif = aporta != null && requerido > 0 ? aporta - requerido : null
                const bien = dif != null && dif >= 0
                return (
                  <li key={n.key} className="py-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="font-semibold text-tinta">{n.label}</h3>
                      <p className="text-sm text-gray-500">
                        <span className="font-heading text-xl font-bold text-tinta tabular-nums">{aporta != null && aporta > 0 ? numero(aporta, 2) : '—'}</span>
                        {' '}de <span className="font-semibold text-tinta tabular-nums">{requerido > 0 ? `${numero(requerido, 2)} ${n.unidad}` : '—'}</span>
                      </p>
                    </div>
                    <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100"><div className={cn('barra-se-llena h-full rounded-full', bien ? 'bg-monte' : 'bg-red-500')} style={{ width: `${dif != null ? Math.min(100, ((aporta ?? 0) / requerido) * 100) : 0}%` }} /></div>
                    <p className={cn('mt-1.5 text-xs font-semibold', dif == null ? 'text-gray-400' : bien ? 'text-green-700' : 'text-red-600')}>
                      {dif == null ? 'Sin datos para comparar' : bien ? `Alcanza, sobran ${fijo(dif, 2)} ${n.unidad}` : `Faltan ${fijo(-dif, 2)} ${n.unidad}`}
                    </p>
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel icono="reloj" titulo="Consumos registrados">
            {consumos.length === 0 ? <p className="text-sm text-gray-500">Sin consumos registrados.</p> : (
              <PorMes filas={consumos} clave={c => c.id} render={c => (
                <>
                  <HojaFecha fecha={c.fecha} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-tinta">{tipos.find(t => t.id === c.tipo_alimento_id)?.nombre ?? '—'}</span>
                  <span className="shrink-0 text-sm font-bold text-tinta tabular-nums">{fijo(Number(c.alimento_kg), 1)} kg</span>
                  <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-red-600" onClick={() => quitarConsumo(c)}>Quitar</Button>
                </>
              )} />
            )}
          </Panel>
        </>
      )}

      {lote && (
        <>
          <CrearTipoAlimentoGenericoModal
            open={modalTipo}
            onClose={() => { setModalTipo(false); setTipoEditar(null) }}
            fincaId={lote.finca_id}
            loteId={lote.id}
            config={config}
            tipoExistente={tipoEditar}
            onCreated={fetchAll}
          />
          <EditarRequerimientosGenericoModal
            open={modalRequerimientos}
            onClose={() => setModalRequerimientos(false)}
            loteId={lote.id}
            fincaId={lote.finca_id}
            config={config}
            actual={requerimientos}
            historial={requerimientosHistorial}
            onUpdated={fetchAll}
          />
          <RegistrarConsumoGenericoModal
            open={modalConsumo}
            onClose={() => setModalConsumo(false)}
            loteId={lote.id}
            fincaId={lote.finca_id}
            config={config}
            tiposAlimento={tiposActivos}
            etapaLote={etapaLote}
            onCreated={fetchAll}
          />
        </>
      )}
    </div>
  )
}
