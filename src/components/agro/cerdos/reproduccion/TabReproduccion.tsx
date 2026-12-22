'use client'

import { puntajeDescarte } from '@/lib/reproduccionCerdos'
import { Indicador } from '@/components/ui/indicador'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import RegistrarReproductoraModal from './RegistrarReproductoraModal'
import RegistrarServicioModal from './RegistrarServicioModal'
import RegistrarPartoModal from './RegistrarPartoModal'
import RegistrarDesteteModal from './RegistrarDesteteModal'
import FichaCerdaModal, { MarcaIncompleto } from './FichaCerdaModal'
import { faltaEnServicioGuardado } from '@/lib/serviciosCerdas'
import ResultadoServicioModal from './ResultadoServicioModal'
import type { Database } from '@/types/database'
import {
  ESTADOS_REPRODUCTORA,
  diaDeGestacion, diasDesde, edadTexto, sincronizarPieDeCria,
} from '@/lib/cerdos'
import {
  actualizarEstadoCerda, desdeCuando, sincronizarEstados, type ResultadoEstado,
} from '@/lib/estadoCerda'
import { hoyLocal } from '@/lib/fechas'
import { useConfigCerdos } from '@/lib/useConfigCerdos'
import { nombrePuestos, type NaveRef } from '@/lib/instalaciones'
import { alertasPieDeCria, alertasParaRol, nivelBandeja } from '@/lib/alertasCerdos'
import { useRolFinca } from '@/components/agro/RolProvider'
import { BandejaAlertas } from '@/components/ui/widgets/Alertas'
import { Ic } from '@/components/ui/icon'
import MachosModal from './MachosModal'
import AdopcionModal from './AdopcionModal'
import TrasladarCerdaModal from './TrasladarCerdaModal'
import ResumenNaveCria from './ResumenNaveCria'
import type { MotivoTraslado } from '@/lib/trasladosCerdas'
import { fijo } from '@/lib/numeros'
import { Info } from '@/components/ui/info'

type LoteCerdos = Database['public']['Tables']['lotes_cerdos']['Row']
type Reproductora = Database['public']['Tables']['reproductoras_cerdos']['Row']
type Servicio = Database['public']['Tables']['servicios_cerdos']['Row']
type Parto = Database['public']['Tables']['partos_cerdos']['Row']
type Destete = Database['public']['Tables']['destetes_cerdos']['Row']

type Aplicacion = Database['public']['Tables']['inseminaciones_cerdos']['Row']
type EventoGestacion = Database['public']['Tables']['eventos_gestacion_cerdos']['Row']

type Lechon = Database['public']['Tables']['lechones_cerdos']['Row']

type SubTab = 'hembras' | 'servicios' | 'partos' | 'lechones' | 'destetes'

interface Props {
  loteActual: LoteCerdos
  onLoteUpdated: () => void
  /** La nave que se está viendo: solo sus cerdas y lo de ellas */
  nave: NaveRef
  /** Las naves de cría de la granja, para pasar una cerda de una a otra */
  naves: NaveRef[]
  /**
   * 'resumen': lo que pasa con las cerdas de la nave (va en Diario, la primera pestaña).
   * 'registro': hembras, servicios, partos… según la etapa de la nave (José, 23 nov 2026).
   */
  modo?: 'resumen' | 'registro'
}

/**
 * Lo que se maneja en cada nave según su etapa (José): en gestación, celos y
 * servicios; en parideras, el parto, la lactancia y el destete. Si la granja no
 * tiene nave de parideras, la de gestación lo maneja todo.
 */
function subTabsDeNave(uso: string | null, hayParideras: boolean): SubTab[] {
  if (uso === 'gestacion') return hayParideras ? ['hembras', 'servicios'] : ['hembras', 'servicios', 'partos', 'lechones', 'destetes']
  if (uso === 'parideras') return ['hembras', 'partos', 'lechones', 'destetes']
  if (uso === 'cuarentena' || uso === 'berraco') return ['hembras']
  return ['hembras', 'servicios', 'partos', 'lechones', 'destetes']
}

/**
 * Las cerdas de una nave y su ciclo: hembras, servicios, partos, lechones y
 * destetes. Lo que ya terminó (camadas destetadas y sus lechones) sale de aquí y
 * queda en el Historial.
 */
export default function TabReproduccion({ loteActual, onLoteUpdated, nave, naves, modo = 'registro' }: Props) {
  const cfg = useConfigCerdos()
  const supabase = createClient()
  const [subTabElegido, setSubTab] = useState<SubTab>('hembras')
  const rolFinca = useRolFinca()
  const [hembras, setHembras] = useState<Reproductora[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [aplicaciones, setAplicaciones] = useState<Aplicacion[]>([])
  const [partos, setPartos] = useState<Parto[]>([])
  const [destetes, setDestetes] = useState<Destete[]>([])
  const [loading, setLoading] = useState(true)
  const [modalHembra, setModalHembra] = useState(false)
  const [hembraEditar, setHembraEditar] = useState<Reproductora | null>(null)
  const [modalServicio, setModalServicio] = useState(false)
  const [servicioEditar, setServicioEditar] = useState<Servicio | null>(null)
  const [modalParto, setModalParto] = useState(false)
  const [partoEditar, setPartoEditar] = useState<Parto | null>(null)
  const [eventos, setEventos] = useState<EventoGestacion[]>([])
  // El estado calculado de cada cerda (lib/estadoCerda), con desde cuándo
  const [estados, setEstados] = useState<Map<string, ResultadoEstado>>(new Map())
  const [servicioResultado, setServicioResultado] = useState<Servicio | null>(null)
  const [lechones, setLechones] = useState<Lechon[]>([])
  const [fichaCerda, setFichaCerda] = useState<Reproductora | null>(null)
  // Un plantel grande no se lee como lista: primero los grupos, y al abrir uno su detalle
  const [grupoHembras, setGrupoHembras] = useState<string | null>(null)
  const [servicioParaParto, setServicioParaParto] = useState<Servicio | null>(null)
  const [modalDestete, setModalDestete] = useState(false)
  // Fase 1 de cerdos: machos y celadores, y cambio de madre
  const [modalMachos, setModalMachos] = useState(false)
  const [modalAdopcion, setModalAdopcion] = useState(false)
  const [partoParaDestete, setPartoParaDestete] = useState<Parto | null>(null)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<string | null>(null)
  const [traslado, setTraslado] = useState<{ cerda: Reproductora; motivo: MotivoTraslado; aviso?: string | null } | null>(null)
  // "Servir" desde la fila de la cerda (CB-01): el servicio se abre con ella ya elegida
  const [servirCerda, setServirCerda] = useState<string | null>(null)
  const hayParideras = naves.some(n => n.uso === 'parideras')

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const [h, s, p, d, ev] = await Promise.all([
      supabase.from('reproductoras_cerdos').select('*').eq('lote_id', loteActual.id).eq('ubicacion_id', nave.id).order('codigo'),
      supabase.from('servicios_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha_servicio', { ascending: false }),
      supabase.from('partos_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha_parto', { ascending: false }),
      supabase.from('destetes_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha_destete', { ascending: false }),
      supabase.from('eventos_gestacion_cerdos').select('*').eq('lote_id', loteActual.id).order('fecha', { ascending: false }),
    ])
    // Lo de la nave: los registros de sus cerdas
    const deLaNave = new Set((h.data ?? []).map(x => x.id))
    const serviciosNave = (s.data ?? []).filter(x => deLaNave.has(x.reproductora_id))
    // Las aplicaciones de cada servicio: van aparte porque son varias por servicio
    const ids = serviciosNave.map(x => x.id)
    const ap = ids.length > 0
      ? await supabase.from('inseminaciones_cerdos').select('*').in('servicio_id', ids).order('fecha')
      : { data: [] }
    setAplicaciones(ap.data ?? [])
    const lech = await supabase.from('lechones_cerdos').select('*').eq('lote_id', loteActual.id).order('codigo')
    setLechones((lech.data ?? []).filter(x => x.madre_id && deLaNave.has(x.madre_id)))
    const partosNave = (p.data ?? []).filter(x => deLaNave.has(x.reproductora_id))
    const destetesNave = (d.data ?? []).filter(x => deLaNave.has(x.reproductora_id))
    const eventosNave = (ev.data ?? []).filter(x => deLaNave.has(x.reproductora_id))
    // El estado de cada cerda sale de su historia; si el guardado quedó viejo
    // (p. ej. ya pasaron los días sin celo), se pone al día en la base
    const calculados = await sincronizarEstados(supabase, {
      cerdas: h.data ?? [], servicios: serviciosNave, eventos: eventosNave, partos: partosNave, destetes: destetesNave, cfg,
    })
    setEstados(calculados)
    setHembras((h.data ?? []).map(x => {
      const r = calculados.get(x.id)
      return r ? { ...x, estado: r.estado, numero_partos: r.numeroPartos } : x
    }))
    setServicios(serviciosNave)
    setPartos(partosNave)
    setDestetes(destetesNave)
    setEventos(eventosNave)
    setLoading(false)
  }, [loteActual.id, nave.id, supabase, cfg])

  useEffect(() => { fetchAll() }, [fetchAll])

  function fmt(d: string) {
    return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const hembraPorId = new Map(hembras.map(h => [h.id, h]))
  const aplicacionesPorServicio = new Map<string, Aplicacion[]>()
  for (const ap of aplicaciones) {
    const lista = aplicacionesPorServicio.get(ap.servicio_id) ?? []
    lista.push(ap)
    aplicacionesPorServicio.set(ap.servicio_id, lista)
  }
  const activas = hembras.filter(h => h.estado !== 'descartada')
  const gestantes = activas.filter(h => h.estado === 'gestante')

  // Indicadores del núcleo
  const hoyStr = hoyLocal()
  const mesActual = hoyStr.slice(0, 7)
  const partosMes = partos.filter(p => p.fecha_parto.slice(0, 7) === mesActual)
  const nacidosVivosTotal = partos.reduce((s, p) => s + p.nacidos_vivos, 0)
  const promedioNacidosVivos = partos.length > 0 ? (nacidosVivosTotal / partos.length).toFixed(1) : null
  const nacidosTotales = partos.reduce((s, p) => s + p.nacidos_vivos + p.nacidos_muertos + p.momificados, 0)
  const mortalidadNacimiento = nacidosTotales > 0
    ? fijo(((nacidosTotales - nacidosVivosTotal) / nacidosTotales) * 100, 1)
    : null
  const destetadosTotal = destetes.reduce((s, d) => s + d.lechones_destetados, 0)

  // Servicios pendientes de confirmar preñez y partos que ya vienen
  const serviciosActivos = servicios.filter(s => s.estado === 'pendiente' || s.estado === 'confirmado')
  const candidatasDescarte = activas.map(c => {
    const deC = (xs: { reproductora_id: string }[]) => xs.filter(x => x.reproductora_id === c.id)
    const ps = deC(partos) as Parto[]
    const ev = deC(eventos) as EventoGestacion[]
    const est = estados.get(c.id)
    const r = puntajeDescarte({
      partos: ps.length + (c.partos_previos ?? 0),
      repeticiones: ev.filter(e => e.tipo === 'repeticion').length,
      abortos: ev.filter(e => e.tipo === 'aborto').length,
      vivosPorParto: ps.length ? ps.reduce((t, p) => t + p.nacidos_vivos, 0) / ps.length : null,
      diasRecuperacion: est?.estado === 'en_recuperacion' && est.desde ? diasDesde(est.desde) : null,
    }, cfg)
    return { cerda: c, ...r }
  }).filter(c => c.puntaje >= 40).sort((a, b) => b.puntaje - a.puntaje)
  const porConfirmar = serviciosActivos.filter(s => !s.prenez_confirmada && diasDesde(s.fecha_servicio) >= cfg.reproduccion.diaConfirmacion)

  // Camadas sin destetar, con su día de lactancia
  const partosConDestete = new Set(destetes.map(d => d.parto_id).filter(Boolean))
  const camadasLactando = partos.filter(p => !partosConDestete.has(p.id))
  // El parto más cercano de las hembras preñadas, para el cuadro de "por venir"
  const proximoParto = serviciosActivos
    .filter(s => s.fecha_probable_parto)
    .map(s => s.fecha_probable_parto!)
    .sort()[0] ?? null

  // Lechones que siguen con la madre: al destetarse pasan al Historial
  const lechonesLactantes = lechones.filter(l => l.estado === 'lactante')

  // Las hembras por estado: es como las mira el encargado del plantel
  const gruposHembras = [
    { id: 'gestante', label: 'Gestantes', uno: 'gestante', tono: 'bg-purple-50 text-purple-800 ring-purple-200' },
    { id: 'lactante', label: 'Lactantes', uno: 'lactante', tono: 'bg-pink-50 text-pink-800 ring-pink-200' },
    { id: 'servida', label: 'Servidas', uno: 'servida', tono: 'bg-blue-50 text-blue-800 ring-blue-200' },
    { id: 'vacia', label: 'Vacías', uno: 'vacía', tono: 'bg-gray-50 text-gray-700 ring-gray-200' },
    { id: 'repetidora', label: 'Repetidoras', uno: 'repetidora', tono: 'bg-amber-50 text-amber-800 ring-amber-200' },
    { id: 'aborto', label: 'Abortaron', uno: 'abortó', tono: 'bg-red-50 text-red-700 ring-red-200' },
    { id: 'en_recuperacion', label: 'En recuperación', uno: 'en recuperación', tono: 'bg-amber-50 text-amber-800 ring-amber-200' },
    { id: 'en_cuarentena', label: 'En cuarentena', uno: 'en cuarentena', tono: 'bg-sky-50 text-sky-800 ring-sky-200' },
    { id: 'descartada', label: 'Descartadas', uno: 'descartada', tono: 'bg-red-50 text-red-700 ring-red-200' },
  ].map(g => ({ ...g, total: hembras.filter(h => h.estado === g.id).length }))
    .filter(g => g.total > 0)

  const hembrasVisibles = grupoHembras === null
    ? hembras
    : grupoHembras === '__todas__'
      ? hembras
      : hembras.filter(h => h.estado === grupoHembras)

  // Si la nave tiene jaulas o parideras numeradas, la tabla muestra el número de cada cerda
  const puestoNave = nave.puestos ? nombrePuestos(nave.uso)?.replace(/s$/, '') ?? null : null

  // Las alertas de las cerdas de esta nave salen del motor (parto, traslado, celo, destete)
  // Cada rol ve las alertas que le tocan (lib/alertasCerdos)
  const alertas = alertasParaRol(alertasPieDeCria({
    cerdas: hembras, servicios, partos, destetes, eventos, cfg, hoy: hoyStr,
    naveDeParideras: id => naves.some(n => n.id === id && n.uso === 'parideras'),
  }), rolFinca)

  /**
   * Borrar un registro deshace lo que ese registro había cambiado: si se borra el
   * parto, la cerda vuelve a estar preñada y su servicio a estar confirmado; si se
   * borra el destete, la cerda vuelve a lactante.
   */
  async function eliminar(tabla: 'reproductoras_cerdos' | 'servicios_cerdos' | 'partos_cerdos', id: string) {
    const key = `${tabla}-${id}`
    if (confirmandoEliminar !== key) { setConfirmandoEliminar(key); return }
    setConfirmandoEliminar(null)

    const parto = tabla === 'partos_cerdos' ? partos.find(p => p.id === id) ?? null : null
    const servicio = tabla === 'servicios_cerdos' ? servicios.find(x => x.id === id) ?? null : null

    // Una camada destetada ya salió: primero se anula su destete en el Historial
    if (parto && partosConDestete.has(parto.id)) {
      toast.error('Esta camada ya se destetó: anula el destete en el Historial antes de borrar el parto')
      return
    }

    const { error } = await supabase.from(tabla).delete().eq('id', id)
    if (error) { toast.error('Error al eliminar el registro'); return }
    if (tabla === 'reproductoras_cerdos') await sincronizarPieDeCria(supabase, loteActual.id)

    if (parto) {
      const hembra = hembraPorId.get(parto.reproductora_id)
      if (parto.servicio_id) {
        await supabase.from('servicios_cerdos')
          .update({ estado: 'confirmado', prenez_confirmada: true })
          .eq('id', parto.servicio_id)
      }
      // El estado y el número de partos salen de su historia (lib/estadoCerda)
      await actualizarEstadoCerda(supabase, parto.reproductora_id, cfg)
      toast.success(`Parto eliminado · ${hembra?.codigo ?? 'la hembra'} vuelve a figurar preñada`)
    } else if (servicio) {
      // Sus eventos (repetición, vacía, aborto) se borran con él
      await actualizarEstadoCerda(supabase, servicio.reproductora_id, cfg)
      toast.success('Servicio eliminado')
    } else {
      toast.success('Registro eliminado')
    }
    fetchAll()
  }

  const deLaNave = subTabsDeNave(nave.uso, hayParideras)
  const subTabs: { id: SubTab; label: string; count: number }[] = ([
    { id: 'hembras', label: 'Hembras', count: activas.length },
    { id: 'servicios', label: 'Servicios', count: servicios.length },
    { id: 'partos', label: 'Partos', count: partos.length },
    { id: 'lechones', label: 'Lechones', count: lechonesLactantes.length },
    { id: 'destetes', label: 'Destetes', count: camadasLactando.length },
  ] as const).filter(t => deLaNave.includes(t.id))
  const subTab = deLaNave.includes(subTabElegido) ? subTabElegido : deLaNave[0]
  const sePuedeParir = deLaNave.includes('partos')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">{nave.nombre} <Info className="ml-1">Gestación de {cfg.reproduccion.diasGestacion} días · destete entre los {cfg.reproduccion.lactanciaMin} y los {cfg.reproduccion.lactanciaMax} días · la cerda repite celo a los {cfg.reproduccion.cicloEstral} días si no prendió</Info></h2>
        </div>
        {modo === 'registro' && <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="text-sm" onClick={() => setModalMachos(true)}>
            <Ic n="cerdo" /> Machos y celadores
          </Button>
          {(subTab === 'partos' || subTab === 'destetes') && (
            <Button variant="outline" className="text-sm" onClick={() => setModalAdopcion(true)}>
              <Ic n="ciclo" /> Cambio de madre
            </Button>
          )}
          {subTab === 'hembras' && (
            <Button onClick={() => { setHembraEditar(null); setModalHembra(true) }} className="bg-green-700 hover:bg-green-700 text-white text-sm">
              + Registrar hembra
            </Button>
          )}
          {subTab === 'servicios' && (
            <Button
              onClick={() => { setServicioEditar(null); setServirCerda(null); setModalServicio(true) }}
              disabled={activas.length === 0}
              className="bg-green-700 hover:bg-green-700 text-white text-sm"
            >
              + Registrar servicio
            </Button>
          )}
          {subTab === 'partos' && (
            <Button
              onClick={() => { setServicioParaParto(null); setPartoEditar(null); setModalParto(true) }}
              disabled={activas.length === 0}
              className="bg-green-700 hover:bg-green-700 text-white text-sm"
            >
              + Registrar parto
            </Button>
          )}
          {subTab === 'destetes' && (
            <Button
              onClick={() => { setPartoParaDestete(null); setModalDestete(true) }}
              disabled={camadasLactando.length === 0}
              className="bg-green-700 hover:bg-green-700 text-white text-sm"
            >
              + Registrar destete
            </Button>
          )}
        </div>}
      </div>

      {modo === 'resumen' && <>
      {/* Lo que hay que hacer con las cerdas de esta nave (motor de alertas: src/lib/alertasCerdos.ts) */}
      <BandejaAlertas titulo="Para hacer" alertas={[
        // Cerdas que conviene revisar para descarte (lib/reproduccionCerdos; los criterios están en Parámetros)
        ...candidatasDescarte.map(c => ({
          id: `descarte:${c.cerda.id}`, nivel: (c.puntaje >= 60 ? 'urgente' : 'revisar') as 'urgente' | 'revisar',
          texto: `${c.cerda.codigo}: candidata a descarte (${c.puntaje}/100)`,
          detalle: `${c.razones.join(' · ')}. Es una sugerencia para los profesores, no una decisión.`,
        })),
        ...alertas.map(a => {
          // El aviso de parideras trae el botón para hacer el traslado ahí mismo
          const cerda = a.tipo === 'traslado_parideras' ? hembraPorId.get(a.sujeto.id) : undefined
          return {
            id: a.id, nivel: nivelBandeja(a.prioridad), texto: a.texto, detalle: a.detalle,
            ...(cerda && hayParideras ? { accion: { texto: 'Pasar a parideras', onClick: () => setTraslado({ cerda, motivo: 'parto' }) } } : {}),
          }
        }),
        ...(porConfirmar.length > 0 ? [{
          id: 'por-confirmar', nivel: 'revisar' as const,
          texto: `${porConfirmar.length} ${porConfirmar.length === 1 ? 'hembra servida lleva' : 'hembras servidas llevan'} ${cfg.reproduccion.diaConfirmacion} días o más sin confirmar preñez`,
          detalle: porConfirmar.map(s => hembraPorId.get(s.reproductora_id)?.codigo ?? '—').join(', '),
        }] : []),
      ]} />

      {/* KPIs del núcleo de cría */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Indicador tono="pink" icono="cerdo" etiqueta="Hembras activas" valor={activas.length} detalle={gruposHembras.filter(g => g.id !== 'descartada').map(g => `${g.total} ${g.total === 1 ? g.uno : g.label.toLowerCase()}`).join(' · ') || 'Sin hembras'} />
        {activas.some(h => h.racion_kg_dia != null) && (
          <Indicador tono="amber" icono="alimento" etiqueta="Ración de las cerdas"
            valor={`${activas.reduce((t, h) => t + Number(h.racion_kg_dia ?? 0), 0).toLocaleString('es-CO', { maximumFractionDigits: 1 })} kg/día`}
            detalle={`${activas.filter(h => h.racion_kg_dia != null).length} de ${activas.length} con ración (se pone en su ficha)`} />
        )}
        {gestantes.length > 0 && (
          <Indicador
            tono="purple" icono="tetero" etiqueta="Partos por venir" valor={gestantes.length}
            detalle={proximoParto ? `El más cercano el ${fmt(proximoParto)}` : 'Sin fecha probable registrada'}
          />
        )}
        {/* Lo de partos solo cuando ya hubo uno: antes no hay nada que medir */}
        {partos.length > 0 && (
          <>
            <Indicador tono="purple" icono="tetero" etiqueta="Nacidos vivos / parto" valor={promedioNacidosVivos ?? '—'} detalle={<>{partos.length} partos registrados</>} />
            <Indicador tono="gray" icono="muerte" etiqueta="Mortinatos + momias" valor={mortalidadNacimiento ? `${mortalidadNacimiento}%` : '—'} detalle="de los nacidos totales" />
            <Indicador tono="green" icono="brote" etiqueta="Lechones destetados" valor={destetadosTotal} detalle={<>{partosMes.length} partos este mes</>} />
          </>
        )}
      </div>

      {!loading && (
        <ResumenNaveCria nave={nave} hembras={hembras} estados={estados} servicios={serviciosActivos} camadas={camadasLactando}
          lechones={lechones} cfg={cfg} hayParideras={hayParideras}
          onTrasladar={(cerda, motivo) => setTraslado({ cerda, motivo })}
          onParir={sv => { setServicioParaParto(sv); setPartoEditar(null); setModalParto(true) }}
          onDestetar={p => { setPartoParaDestete(p); setModalDestete(true) }}
          onVerCerda={setFichaCerda} />
      )}
      </>}

      {modo === 'registro' && <>
      <div className="flex flex-wrap gap-x-2 border-b border-gray-200 pb-0">
        {subTabs.map(t => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={cn(
              'px-3 sm:px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
              subTab === t.id ? 'border-pink-600 text-pink-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {t.label}
            {t.count > 0 && <span className="ml-1.5 bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">{t.count}</span>}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : subTab === 'hembras' ? (
            hembras.length === 0 ? (
              <Vacio emoji="" texto="Sin hembras registradas" accion={() => { setHembraEditar(null); setModalHembra(true) }} etiqueta="+ Registrar hembra" />
            ) : (
              <>
              {/* Los grupos primero: se entra al que interesa en vez de leer toda la lista */}
              <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-3">
                <button
                  type="button"
                  onClick={() => setGrupoHembras('__todas__')}
                  className={`rounded-xl px-3 py-2 text-left text-xs ring-1 transition-colors ${
                    grupoHembras === '__todas__' || grupoHembras === null
                      ? 'bg-gray-900 text-white ring-gray-900'
                      : 'bg-white text-gray-600 ring-gray-200 hover:ring-gray-300'
                  }`}
                >
                  <span className="block text-base font-semibold leading-none">{hembras.length}</span>
                  <span className="text-[0.6875rem]">Todas</span>
                </button>
                {gruposHembras.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGrupoHembras(grupoHembras === g.id ? '__todas__' : g.id)}
                    className={`rounded-xl px-3 py-2 text-left text-xs ring-1 transition-colors ${g.tono} ${
                      grupoHembras === g.id ? 'ring-2' : 'hover:ring-2'
                    }`}
                  >
                    <span className="block text-base font-semibold leading-none">{g.total}</span>
                    <span className="text-[0.6875rem]">{g.label}</span>
                  </button>
                ))}
                {grupoHembras && grupoHembras !== '__todas__' && (
                  <span className="text-xs text-gray-500">
                    Mostrando {hembrasVisibles.length} de {hembras.length}
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      {puestoNave && <TableHead className="capitalize">{puestoNave}</TableHead>}
                      <TableHead>Nombre</TableHead>
                      <TableHead>Edad</TableHead>
                      <TableHead className="text-right">Partos</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Situación</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hembrasVisibles.map(h => {
                      const servicioActivo = servicios.find(s => s.reproductora_id === h.id && (s.estado === 'pendiente' || s.estado === 'confirmado'))
                      const dia = servicioActivo ? diaDeGestacion(servicioActivo.fecha_servicio) : null
                      const partoAbierto = camadasLactando.find(p => p.reproductora_id === h.id)
                      const estado = ESTADOS_REPRODUCTORA[h.estado] ?? { label: h.estado, clase: 'bg-gray-100 text-gray-700 border-gray-300' }
                      return (
                        <TableRow key={h.id}>
                          <TableCell className="text-sm font-medium">
                            <button
                              type="button"
                              className="text-left text-pink-700 underline-offset-2 hover:underline"
                              onClick={() => setFichaCerda(h)}
                            >
                              {h.codigo}
                            </button>
                            {/* El código es el número de su marca: debajo solo va qué marca es */}
                            {h.tipo_identificacion && (
                              <span className="block text-[0.6875rem] font-normal text-gray-400">
                                {h.tipo_identificacion}{h.identificacion && h.identificacion !== h.codigo ? ` ${h.identificacion}` : ''}
                              </span>
                            )}
                          </TableCell>
                          {puestoNave && <TableCell className="text-sm tabular-nums text-gray-600">{h.puesto ?? '—'}</TableCell>}
                          <TableCell className="text-sm text-gray-600">{h.nombre ?? '—'}</TableCell>
                          <TableCell className="text-sm text-gray-500">{edadTexto(h.fecha_nacimiento)}</TableCell>
                          <TableCell className="text-right text-sm">{h.numero_partos}</TableCell>
                          <TableCell><Badge className={cn('text-[10px] border', estado.clase)}>{estado.label}</Badge></TableCell>
                          <TableCell className="text-xs text-gray-500">
                            {partoAbierto
                              ? `Día ${diasDesde(partoAbierto.fecha_parto)} de lactancia`
                              : dia != null
                                ? `Día ${dia} de gestación${servicioActivo?.fecha_probable_parto ? ` · parto ${fmt(servicioActivo.fecha_probable_parto)}` : ''}`
                                : estados.get(h.id) && h.estado !== 'descartada'
                                  ? (desdeCuando(estados.get(h.id)!) ?? '—')
                                  : '—'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              {/* CB-01: servir a la vacía, repetidora o que abortó, sin buscarla en el formulario */}
                              {deLaNave.includes('servicios') && ['vacia', 'repetidora', 'aborto'].includes(h.estado) && (
                                <Button size="sm" variant="outline" className="h-7 text-xs"
                                  onClick={() => { setServicioEditar(null); setServirCerda(h.id); setModalServicio(true) }}>
                                  Servir
                                </Button>
                              )}
                              {/* CB-01: la servida o gestante pasa a parideras; si falta mucho para el parto, se avisa */}
                              {nave.uso === 'gestacion' && hayParideras && servicioActivo && (h.estado === 'servida' || h.estado === 'gestante') && (() => {
                                const faltan = servicioActivo.fecha_probable_parto ? diasDesde(hoyStr, servicioActivo.fecha_probable_parto) : null
                                const aviso = faltan != null && faltan > cfg.reproduccion.avisoParto
                                  ? `Faltan ${faltan} días para el parto. ¿Enviarla ya a parideras?` : null
                                return (
                                  <Button size="sm" variant="outline" className="h-7 text-xs"
                                    onClick={() => setTraslado({ cerda: h, motivo: 'parto', aviso })}>
                                    Enviar a parideras
                                  </Button>
                                )
                              })()}
                              {/* CB-04: el parto se registra desde la lista de la nave donde se pare */}
                              {sePuedeParir && servicioActivo && (h.estado === 'servida' || h.estado === 'gestante') && (
                                <Button size="sm" className="h-7 bg-green-700 text-xs text-white hover:bg-green-700"
                                  onClick={() => { setServicioParaParto(servicioActivo); setPartoEditar(null); setModalParto(true) }}>
                                  Parió
                                </Button>
                              )}
                              {h.estado !== 'descartada' && naves.length > 1 && (
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" title="Trasladar a otra nave"
                                  onClick={() => setTraslado({ cerda: h, motivo: nave.uso === 'gestacion' && h.estado === 'gestante' && hayParideras ? 'parto' : nave.uso === 'parideras' ? 'destete' : 'otro' })}>
                                  <Ic n="flecha" />
                                </Button>
                              )}
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" onClick={() => { setHembraEditar(h); setModalHembra(true) }}><Ic n="editar" /></Button>
                              <Button
                                size="sm" variant="ghost"
                                className={confirmandoEliminar === `reproductoras_cerdos-${h.id}` ? 'h-7 px-2 text-xs text-white bg-red-600 hover:bg-red-700' : 'h-7 px-2 text-xs text-red-600'}
                                onClick={() => eliminar('reproductoras_cerdos', h.id)}
                              >
                                {confirmandoEliminar === `reproductoras_cerdos-${h.id}` ? '¿Confirmar?' : <Ic n="borrar" />}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              </>
            )
          ) : subTab === 'servicios' ? (
            servicios.length === 0 ? (
              <Vacio emoji="" texto="Sin servicios registrados" accion={() => { setServicioEditar(null); setModalServicio(true) }} etiqueta="+ Registrar servicio" />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Hembra</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Semen</TableHead>
                      <TableHead>Aplicaciones</TableHead>
                      <TableHead>Parto probable</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {servicios.map(s => {
                      const h = hembraPorId.get(s.reproductora_id)
                      const dia = diaDeGestacion(s.fecha_servicio)
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="text-sm">{fmt(s.fecha_servicio)}</TableCell>
                          <TableCell className="text-sm font-medium">{h?.codigo ?? '—'}</TableCell>
                          <TableCell className="text-sm text-gray-600">{s.tipo === 'monta_natural' ? 'Monta' : 'Inseminación'}</TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {s.codigo_semen ?? s.verraco ?? '—'}
                            {s.codigo_semen && s.verraco && <span className="block text-[0.6875rem] text-gray-400">{s.verraco}</span>}
                            {s.origen_semen === 'propio' && <span className="block text-[0.6875rem] text-gray-400">semen propio{s.fecha_recoleccion ? ` · recogido ${s.fecha_recoleccion}` : ''}</span>}
                            {(s.grupo_sincronizado || s.inseminador) && (
                              <span className="block text-[0.6875rem] text-gray-400">{[s.grupo_sincronizado, s.inseminador && `inseminó ${s.inseminador}`].filter(Boolean).join(' · ')}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-gray-500">
                            {(aplicacionesPorServicio.get(s.id) ?? []).length === 0
                              ? (s.numero_dosis ? `${s.numero_dosis} dosis` : '—')
                              : (aplicacionesPorServicio.get(s.id) ?? []).map(ap => (
                                  <span key={ap.id} className="block">
                                    {fmt(ap.fecha)}{ap.hora ? ` · ${ap.hora.slice(0, 5)}` : ''}
                                  </span>
                                ))}
                            <MarcaIncompleto falta={faltaEnServicioGuardado(s, (aplicacionesPorServicio.get(s.id) ?? []).map(a => a.hora))} />
                          </TableCell>
                          <TableCell className="text-sm">
                            {s.fecha_probable_parto ? fmt(s.fecha_probable_parto) : '—'}
                            {(s.estado === 'pendiente' || s.estado === 'confirmado') && dia != null && dia <= cfg.reproduccion.diasGestacion && (
                              <span className="block text-[11px] text-gray-400">día {dia} de {cfg.reproduccion.diasGestacion}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {s.estado === 'parido' ? <span className="text-green-700"><Ic n="tetero" /> Parió</span>
                              : s.estado === 'repetido' ? <span className="text-amber-700"><Ic n="repetir" /> Repitió celo</span>
                              : s.estado === 'fallido' ? <span className="text-gray-600"><Ic n="x" /> Salió vacía</span>
                              : s.estado === 'abortado' ? <span className="text-red-600"><Ic n="x" /> Abortó</span>
                              : (
                                <div className="space-y-1.5">
                                  {s.prenez_confirmada
                                    ? <span className="block text-purple-700"><Ic n="listo" /> Preñez confirmada</span>
                                    : <span className="block text-blue-700"><Ic n="reloj" /> Se confirma hacia el día {cfg.reproduccion.diaConfirmacion}</span>}
                                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setServicioResultado(s)}>
                                    ¿Cómo va?
                                  </Button>
                                </div>
                              )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              {/* El parto se registra en parideras; desde gestación la cerda se traslada */}
                              {(s.estado === 'pendiente' || s.estado === 'confirmado') && (sePuedeParir ? (
                                <Button
                                  size="sm" variant="outline" className="h-7 text-xs"
                                  onClick={() => { setServicioParaParto(s); setPartoEditar(null); setModalParto(true) }}
                                >
                                  + Parto
                                </Button>
                              ) : hembraPorId.get(s.reproductora_id) && (
                                <Button size="sm" variant="outline" className="h-7 text-xs"
                                  onClick={() => setTraslado({ cerda: hembraPorId.get(s.reproductora_id)!, motivo: 'parto' })}>
                                  A parideras
                                </Button>
                              ))}
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" onClick={() => { setServicioEditar(s); setModalServicio(true) }}><Ic n="editar" /></Button>
                              <Button
                                size="sm" variant="ghost"
                                className={confirmandoEliminar === `servicios_cerdos-${s.id}` ? 'h-7 px-2 text-xs text-white bg-red-600 hover:bg-red-700' : 'h-7 px-2 text-xs text-red-600'}
                                onClick={() => eliminar('servicios_cerdos', s.id)}
                              >
                                {confirmandoEliminar === `servicios_cerdos-${s.id}` ? '¿Confirmar?' : <Ic n="borrar" />}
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
          ) : subTab === 'lechones' ? (
            lechonesLactantes.length === 0 ? (
              <Vacio emoji="" texto="No hay lechones con sus madres en esta nave" accion={() => setSubTab('partos')} etiqueta="Ver partos" />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Madre</TableHead>
                      <TableHead>Nació</TableHead>
                      <TableHead className="text-right">Días</TableHead>
                      <TableHead className="text-right">Peso al nacer</TableHead>
                      <TableHead>Sexo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lechonesLactantes.map(l => (
                      <TableRow key={l.id}>
                        <TableCell className="py-2 text-sm font-medium">{l.codigo}</TableCell>
                        <TableCell className="py-2 text-sm text-gray-600">{hembraPorId.get(l.madre_id ?? '')?.codigo ?? '—'}</TableCell>
                        <TableCell className="py-2 text-sm text-gray-600">{l.fecha_nacimiento ? fmt(l.fecha_nacimiento) : '—'}</TableCell>
                        <TableCell className="py-2 text-right text-sm">{l.fecha_nacimiento ? diasDesde(l.fecha_nacimiento) : '—'}</TableCell>
                        <TableCell className="py-2 text-right text-sm">
                          {l.peso_nacimiento_kg != null ? `${fijo(Number(l.peso_nacimiento_kg), 2)} kg` : '—'}
                        </TableCell>
                        <TableCell className="py-2 text-sm text-gray-600">{l.sexo ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          ) : subTab === 'partos' ? (
            partos.length === 0 ? (
              <Vacio emoji="" texto="Sin partos registrados" accion={() => { setServicioParaParto(null); setPartoEditar(null); setModalParto(true) }} etiqueta="+ Registrar parto" />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Hembra</TableHead>
                      <TableHead className="text-right">Vivos</TableHead>
                      <TableHead className="text-right">Muertos</TableHead>
                      <TableHead className="text-right">Momias</TableHead>
                      <TableHead className="text-right">Posparto</TableHead>
                      <TableHead className="text-right">Peso camada</TableHead>
                      <TableHead>Lactancia</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partos.map(p => {
                      const h = hembraPorId.get(p.reproductora_id)
                      const destetado = partosConDestete.has(p.id)
                      const dias = diasDesde(p.fecha_parto)
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm">{fmt(p.fecha_parto)}</TableCell>
                          <TableCell className="text-sm font-medium">{h?.codigo ?? '—'}</TableCell>
                          <TableCell className="text-right text-sm font-semibold text-green-700">{p.nacidos_vivos}</TableCell>
                          <TableCell className="text-right text-sm text-red-600">{p.nacidos_muertos || '—'}</TableCell>
                          <TableCell className="text-right text-sm text-gray-500">{p.momificados || '—'}</TableCell>
                          <TableCell className="text-right text-sm text-red-600">{p.muertos_postparto || '—'}</TableCell>
                          <TableCell className="text-right text-sm">
                            {p.peso_camada_kg != null ? `${fijo(Number(p.peso_camada_kg), 1)} kg` : '—'}
                            {p.peso_camada_kg != null && p.nacidos_vivos > 0 && (
                              <span className="block text-[11px] text-gray-400">
                                {fijo(Number(p.peso_camada_kg) / p.nacidos_vivos, 2)} kg/lechón
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {destetado
                              ? <span className="text-green-700"><Ic n="listo" /> Destetada</span>
                              : dias > cfg.reproduccion.lactanciaMax
                                ? <span className="font-medium text-red-700">Día {dias} · destete atrasado</span>
                                : dias >= cfg.reproduccion.lactanciaMin
                                  ? <span className="font-medium text-green-700">Día {dias} · lista para destetar</span>
                                  : <span className="text-gray-500">Día {dias} de {cfg.reproduccion.lactanciaObjetivo}</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              {!destetado && (
                                <Button
                                  size="sm" variant="outline" className="h-7 text-xs"
                                  onClick={() => { setPartoParaDestete(p); setModalDestete(true) }}
                                >
                                  + Destete
                                </Button>
                              )}
                              <Button
                                size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500"
                                onClick={() => { setPartoEditar(p); setServicioParaParto(null); setModalParto(true) }}
                              >
                                <Ic n="editar" />
                              </Button>
                              {!destetado && (
                                <Button
                                  size="sm" variant="ghost"
                                  className={confirmandoEliminar === `partos_cerdos-${p.id}` ? 'h-7 px-2 text-xs text-white bg-red-600 hover:bg-red-700' : 'h-7 px-2 text-xs text-red-600'}
                                  onClick={() => eliminar('partos_cerdos', p.id)}
                                >
                                  {confirmandoEliminar === `partos_cerdos-${p.id}` ? '¿Confirmar?' : <Ic n="borrar" />}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )
          ) : (
            camadasLactando.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-medium text-gray-600">No hay camadas por destetar</p>
                <p className="mt-1 text-xs text-gray-400">Las camadas destetadas, con sus lechones y su destino, quedan en el Historial.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Madre</TableHead>
                      <TableHead>Parto</TableHead>
                      <TableHead className="text-right">Lechones</TableHead>
                      <TableHead>Lactancia</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {camadasLactando.map(p => {
                      const dias = diasDesde(p.fecha_parto)
                      const vivos = lechonesLactantes.filter(l => l.parto_id === p.id).length
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm font-medium">{hembraPorId.get(p.reproductora_id)?.codigo ?? '—'}</TableCell>
                          <TableCell className="text-sm">{fmt(p.fecha_parto)}</TableCell>
                          <TableCell className="text-right text-sm">{vivos > 0 ? vivos : p.nacidos_vivos}</TableCell>
                          <TableCell className="text-xs">
                            {dias > cfg.reproduccion.lactanciaMax
                              ? <span className="font-medium text-red-700">Día {dias} · destete atrasado</span>
                              : dias >= cfg.reproduccion.lactanciaMin
                                ? <span className="font-medium text-green-700">Día {dias} · lista para destetar</span>
                                : <span className="text-gray-500">Día {dias} de {cfg.reproduccion.lactanciaObjetivo}</span>}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" className="h-7 bg-green-700 text-xs text-white hover:bg-green-700"
                              onClick={() => { setPartoParaDestete(p); setModalDestete(true) }}>
                              Destetar
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )
          )}
        </CardContent>
      </Card>
      </>}

      <RegistrarReproductoraModal
        open={modalHembra}
        onClose={() => { setModalHembra(false); setHembraEditar(null) }}
        lote={loteActual}
        naveId={nave.id}
        naves={naves}
        reproductoraExistente={hembraEditar}
        onCreated={() => { fetchAll(); onLoteUpdated() }}
      />
      <RegistrarServicioModal
        open={modalServicio}
        onClose={() => { setModalServicio(false); setServicioEditar(null); setServirCerda(null) }}
        lote={loteActual}
        hembras={activas}
        servicioExistente={servicioEditar}
        hembraInicial={servirCerda}
        onCreated={fetchAll}
      />
      <RegistrarPartoModal
        open={modalParto}
        onClose={() => { setModalParto(false); setServicioParaParto(null); setPartoEditar(null) }}
        lote={loteActual}
        hembras={activas}
        servicios={serviciosActivos}
        servicioPreseleccionado={servicioParaParto}
        partoExistente={partoEditar}
        onCreated={fetchAll}
      />
      <ResultadoServicioModal
        open={servicioResultado != null}
        onClose={() => setServicioResultado(null)}
        servicio={servicioResultado}
        codigoCerda={servicioResultado ? hembraPorId.get(servicioResultado.reproductora_id)?.codigo ?? '' : ''}
        onGuardado={fetchAll}
      />
      <FichaCerdaModal
        open={fichaCerda != null}
        onClose={() => setFichaCerda(null)}
        cerda={fichaCerda}
        onCambio={fetchAll}
      />

      <RegistrarDesteteModal
        open={modalDestete}
        onClose={() => { setModalDestete(false); setPartoParaDestete(null) }}
        lote={loteActual}
        hembras={activas}
        partos={camadasLactando}
        partoPreseleccionado={partoParaDestete}
        naves={naves}
        onCreated={() => { fetchAll(); onLoteUpdated() }}
      />
      {traslado && (
        <TrasladarCerdaModal cerda={traslado.cerda} naves={naves} motivo={traslado.motivo} aviso={traslado.aviso}
          onClose={() => setTraslado(null)} onHecho={() => { fetchAll(); onLoteUpdated() }} />
      )}
      {modalMachos && <MachosModal open={modalMachos} onClose={() => setModalMachos(false)} fincaId={loteActual.finca_id} />}
      {modalAdopcion && (
        <AdopcionModal open={modalAdopcion} onClose={() => setModalAdopcion(false)} fincaId={loteActual.finca_id} hembras={activas}
          onGuardado={() => { fetchAll(); onLoteUpdated() }} />
      )}
    </div>
  )
}

function Vacio({ emoji, texto, accion, etiqueta }: { emoji: string; texto: string; accion: () => void; etiqueta: string }) {
  return (
    <div className="py-10 text-center">
      <p className="text-4xl mb-2">{emoji}</p>
      <p className="text-gray-600 font-medium">{texto}</p>
      <Button onClick={accion} className="mt-4 bg-green-700 hover:bg-green-700 text-white">{etiqueta}</Button>
    </div>
  )
}
