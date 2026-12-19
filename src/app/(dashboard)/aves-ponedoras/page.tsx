'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import AlimentoPrimero from '@/components/agro/aves/AlimentoPrimero'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { cn } from '@/lib/utils'
import { SelectorUnidades, type Unidad } from '@/components/ui/widgets/Selector'
import FranjaSeccion from '@/components/ui/widgets/FranjaSeccion'
import { MenuAcciones } from '@/components/ui/menu-acciones'
import { BandejaAlertas } from '@/components/ui/widgets/Alertas'
import CrearLoteModal from '@/components/agro/aves/CrearLoteModal'
import LotesAnterioresModal from '@/components/agro/aves/LotesAnterioresModal'
import AnalisisFinca from '@/components/agro/reportes/AnalisisFinca'
import ImportarExcelModal from '@/components/agro/aves/produccion/ImportarExcelModal'
import CambiarSalidaModal from '@/components/agro/aves/CambiarSalidaModal'
import AlimentoDelLote from '@/components/agro/alimento/aves/AlimentoDelLote'
import TabRentabilidad from '@/components/agro/aves/rentabilidad/TabRentabilidad'
import TableroReportes from '@/components/agro/reportes/TableroReportes'
import { useRol, usePermisos } from '@/components/agro/RolProvider'
import VisitasModal from '@/components/agro/comun/VisitasModal'
import AccionesLoteModal from '@/components/agro/aves/AccionesLoteModal'
import EditarRegistroLoteModal from '@/components/agro/aves/EditarRegistroLoteModal'
import RegistrarVentaAvesModal from '@/components/agro/finanzas/RegistrarVentaAvesModal'
import { PROPOSITO_LABEL } from '@/lib/lotesAves'
import EditarFincaModal from '@/components/agro/EditarFincaModal'
import TabProduccion from '@/components/agro/aves/produccion/TabProduccion'
import TabAmbiental from '@/components/agro/aves/ambiental/TabAmbiental'
import TabSanitario from '@/components/agro/aves/sanitario/TabSanitario'
import TabEquipos from '@/components/agro/aves/equipos/TabEquipos'
import TabAlimentoAves from '@/components/agro/alimento/aves/TabAlimentoAves'
import TabPesajes from '@/components/agro/aves/pesajes/TabPesajes'
import TabResumenSemanal from '@/components/agro/aves/resumen/TabResumenSemanal'
import { calcularFechaLiberacion } from '@/lib/sanitario'
import type { Database } from '@/types/database'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { nombreSeccion } from '@/lib/especies'
import { recalcularStockAlimentoAves } from '@/lib/inventario'
import { semanaDeVida } from '@/lib/referencias'
import { hoyLocal } from '@/lib/fechas'
import { fijo } from '@/lib/numeros'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type Instalacion = Database['public']['Tables']['instalaciones']['Row']
type Medicacion = Database['public']['Tables']['medicaciones_aves']['Row']
type Equipo = Database['public']['Tables']['equipos_aves']['Row']
type Ambiental = Database['public']['Tables']['parametros_ambientales_aves']['Row']
type Produccion = Database['public']['Tables']['produccion_diaria_aves']['Row']

type Tab = 'produccion' | 'alimento' | 'ambiental' | 'sanitario' | 'equipos' | 'pesajes' | 'semanal' | 'rentabilidad' | 'estadisticas' | 'analisis'

const TABS: { id: Tab; label: string; icon: NombreIcono }[] = [
  { id: 'produccion', label: 'Producción', icon: 'tendencia' },
  { id: 'alimento', label: 'Alimento', icon: 'alimento' },
  { id: 'ambiental', label: 'Ambiental', icon: 'termometro' },
  { id: 'sanitario', label: 'Sanitario', icon: 'vacuna' },
  { id: 'equipos', label: 'Equipos', icon: 'ajustes' },
  { id: 'pesajes', label: 'Pesajes', icon: 'bascula' },
  { id: 'semanal', label: 'Resumen semanal', icon: 'resumen' },
  { id: 'rentabilidad', label: 'Rentabilidad', icon: 'dinero' },
  { id: 'estadisticas', label: 'Estadísticas', icon: 'grafica' },
  // Todo el lote: mejor y peor mes, mortalidad frente a la guía, gráficas, con filtro de tiempo
  { id: 'analisis', label: 'Análisis', icon: 'idea' },
]

const GRUPOS_TABS: { label: string; icon: NombreIcono; ids: Tab[] }[] = [
  { label: 'Producción', icon: 'tendencia', ids: ['produccion'] },
  { label: 'Alimento', icon: 'alimento', ids: ['alimento'] },
  { label: 'Sanidad', icon: 'vacuna', ids: ['sanitario'] },
  { label: 'Galpón', icon: 'termometro', ids: ['ambiental', 'equipos', 'pesajes'] },
  { label: 'Informes', icon: 'grafica', ids: ['semanal', 'rentabilidad', 'estadisticas', 'analisis'] },
]

const fechaLarga = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const esCerrado = (l: { estado: string } | null) => l != null && (l.estado === 'finalizado' || l.estado === 'vendido')

interface Alerta { tipo: 'danger' | 'warning'; mensaje: string }

export default function AvesPonedorasPage() {
  // Los costos y la utilidad no son para el operario
  const puedeVerCostos = useRol() !== 'trabajador'
  // Registrar, importar y cambiar lotes es del administrador y del zootecnista; el recolector solo ve Producción (lib/roles)
  const { manejarLotes, soloProduccion } = usePermisos()
  const [modalVisitas, setModalVisitas] = useState(false)
  const { fincaActual, loading: fincaLoading, refetch: refetchFinca } = useFinca()
  const supabase = createClient()

  const [lotes, setLotes] = useState<LoteAves[]>([])
  // Los que ya salieron: su historial y el vacío sanitario de su galpón
  const [cerrados, setCerrados] = useState<LoteAves[]>([])
  const [verAnteriores, setVerAnteriores] = useState(false)
  // Importar un Excel: 'nuevo' desde la página, o el id del lote desde su pestaña Producción
  const [importarPara, setImportarPara] = useState<string | null>(null)
  // El día que se mira en cada lote: lo comparten Producción y Alimento (null = hoy, o el último día si el lote salió)
  const [diaPorLote, setDiaPorLote] = useState<Record<string, string | null>>({})
  const [cambiarSalida, setCambiarSalida] = useState(false)
  // Acciones del lote (José): cambiar el propósito, trasladar y vender aves
  const [accionLote, setAccionLote] = useState<'proposito' | 'traslado' | null>(null)
  const [editarRegistro, setEditarRegistro] = useState(false)
  const [venderAves, setVenderAves] = useState(false)
  const [loteActual, setLoteActual] = useState<LoteAves | null>(null)
  const [loadingLotes, setLoadingLotes] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('produccion')
  const [modalNuevoLote, setModalNuevoLote] = useState(false)
  // Los galpones son lugares fijos de la finca: se muestran todos, con aves o vacíos
  const [galpones, setGalpones] = useState<Instalacion[]>([])
  // CB-63: sin alimento en la finca no se registran aves (y sin lotes, Galpones no abre)
  const [hayAlimento, setHayAlimento] = useState(true)
  const [galponParaRegistrar, setGalponParaRegistrar] = useState<string | null>(null)
  const [modalFinca, setModalFinca] = useState(false)
  // Lo de hoy de cada galpón: su postura y si ya se registró el día
  const [hoyPorLote, setHoyPorLote] = useState<Record<string, { huevos: number; aves: number | null }>>({})

  // Alertas cross-módulo
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [alertasVersion, setAlertasVersion] = useState(0)
  const bumpAlertas = useCallback(() => setAlertasVersion(v => v + 1), [])

  const fetchLotes = useCallback(async () => {
    if (!fincaActual) return
    setLoadingLotes(true)
    await recalcularStockAlimentoAves(supabase, fincaActual.id)
    const [{ data }, { data: inst }, { data: salieron }, { count: alimentos, error: errAlimentos }] = await Promise.all([
      supabase
        .from('lotes_aves')
        .select('*')
        .eq('finca_id', fincaActual.id)
        .in('estado', ['activo', 'preparacion'])
        .order('nombre'),
      supabase
        .from('instalaciones')
        .select('*')
        .eq('finca_id', fincaActual.id)
        .eq('especie', 'aves_ponedoras')
        .order('nombre'),
      supabase
        .from('lotes_aves')
        .select('*')
        .eq('finca_id', fincaActual.id)
        .in('estado', ['vendido', 'finalizado'])
        .order('fecha_fin', { ascending: false, nullsFirst: false }),
      supabase.from('tipos_alimento_aves').select('id', { count: 'exact', head: true }).eq('finca_id', fincaActual.id).eq('activo', true),
    ])
    // Si la consulta falla no se bloquea la pantalla
    setHayAlimento(!!errAlimentos || (alimentos ?? 0) > 0)
    setLotes(data ?? [])
    setCerrados(salieron ?? [])
    setGalpones(inst ?? [])
    if (data && data.length > 0) {
      const { data: deHoy } = await supabase.from('produccion_diaria_aves').select('lote_id, huevos_totales, aves_en_dia')
        .in('lote_id', data.map(l => l.id)).eq('fecha', hoyLocal())
      setHoyPorLote(Object.fromEntries((deHoy ?? []).map(r => [r.lote_id, { huevos: r.huevos_totales, aves: r.aves_en_dia }])))
    }
    if (data && data.length > 0) {
      if (!loteActual) {
        // Al volver desde Alimento (?lote=), se abre el galpón del que se venía
        const pedido = new URLSearchParams(window.location.search).get('lote')
        setLoteActual(data.find(l => l.id === pedido) ?? data[0])
        // La campana lleva directo al consumo que hay que cambiar (CB-64)
        if (!soloProduccion && new URLSearchParams(window.location.search).get('pestana') === 'alimento') setActiveTab('alimento')
      } else {
        const refrescado = data.find(l => l.id === loteActual.id) ?? (salieron ?? []).find(l => l.id === loteActual.id)
        setLoteActual(refrescado ?? data[0])
      }
    } else if (loteActual) {
      // Sin galpones con aves: si se estaba mirando un lote pasado, sigue abierto
      setLoteActual((salieron ?? []).find(l => l.id === loteActual.id) ?? null)
    }
    setLoadingLotes(false)
  }, [fincaActual, loteActual, supabase])

  useEffect(() => { fetchLotes() }, [fincaActual?.id])

  // Evaluar alertas cuando cambia el lote
  useEffect(() => {
    // Un lote que ya salió no tiene alertas de hoy
    if (!loteActual || esCerrado(loteActual)) { setAlertas([]); return }
    async function evalAlertas() {
      if (!loteActual) return
      const nuevasAlertas: Alerta[] = []

      const [{ data: ultimoAmb }, { data: ultimaProd }, { data: meds }, { data: equiposFalla }] = await Promise.all([
        supabase.from('parametros_ambientales_aves').select('temperatura_interior,nh3_ppm,co2_ppm,humedad_interior').eq('lote_id', loteActual.id).order('fecha', { ascending: false }).limit(1).maybeSingle() as unknown as Promise<{ data: Partial<Ambiental> | null }>,
        supabase.from('produccion_diaria_aves').select('huevos_totales,aves_en_dia').eq('lote_id', loteActual.id).order('fecha', { ascending: false }).limit(1).maybeSingle() as unknown as Promise<{ data: Partial<Produccion> | null }>,
        supabase.from('medicaciones_aves').select('medicamento,fecha_fin,periodo_retiro_dias').eq('lote_id', loteActual.id) as unknown as Promise<{ data: Partial<Medicacion>[] | null }>,
        supabase.from('equipos_aves').select('nombre').eq('lote_id', loteActual.id).eq('estado', 'falla') as unknown as Promise<{ data: Partial<Equipo>[] | null }>,
      ])

      if (ultimoAmb?.temperatura_interior && ultimoAmb.temperatura_interior > 30)
        nuevasAlertas.push({ tipo: 'danger', mensaje: `Temperatura interior: ${ultimoAmb.temperatura_interior}°C — crítico > 30°C` })
      if (ultimoAmb?.nh3_ppm && ultimoAmb.nh3_ppm > 25)
        nuevasAlertas.push({ tipo: 'danger', mensaje: `NH₃: ${ultimoAmb.nh3_ppm} ppm — supera el límite (25 ppm)` })

      // En las primeras semanas de postura lo normal es estar subiendo: no es alerta
      const semanasPostura = loteActual.estado === 'activo' && loteActual.fecha_inicio_postura
        ? (Date.now() - new Date(loteActual.fecha_inicio_postura + 'T00:00:00').getTime()) / (7 * 86_400_000)
        : 0
      if (semanasPostura > 6 && ultimaProd?.huevos_totales && ultimaProd?.aves_en_dia && ultimaProd.aves_en_dia > 0) {
        const postura = (ultimaProd.huevos_totales / ultimaProd.aves_en_dia) * 100
        if (postura < 70)
          nuevasAlertas.push({ tipo: 'warning', mensaje: `Postura: ${fijo(postura, 1)}% — por debajo del umbral (70%)` })
      }

      const hoy = new Date()
      const medEnRetiro = (meds ?? []).filter(m => {
        if (!m.periodo_retiro_dias || !m.fecha_fin) return false
        return calcularFechaLiberacion(m.fecha_fin, m.periodo_retiro_dias) >= hoy
      })
      if (medEnRetiro.length > 0)
        nuevasAlertas.push({ tipo: 'warning', mensaje: `Período de retiro activo: ${medEnRetiro.map(m => m.medicamento).join(', ')}` })

      if ((equiposFalla ?? []).length > 0)
        nuevasAlertas.push({ tipo: 'danger', mensaje: `Equipos con falla: ${(equiposFalla ?? []).map(e => e.nombre).join(', ')}` })

      setAlertas(nuevasAlertas)
    }
    evalAlertas()
  }, [loteActual?.id, supabase, alertasVersion])

  function abrirRegistrarAves(galponId: string | null) {
    if (!hayAlimento) { toast.error('Registra alimento primero: la finca no tiene alimento en el menú Alimento'); return }
    setGalponParaRegistrar(galponId)
    setModalNuevoLote(true)
  }

  const ocupados = new Set(lotes.map(l => l.instalacion_id).filter((x): x is string => Boolean(x)))
  // Las pestañas que le tocan a este galpón y a este rol
  const tabsVisibles = loteActual
    ? TABS.filter(tab => (tab.id !== 'rentabilidad' || puedeVerCostos) && (tab.id !== 'estadisticas' || !esCerrado(loteActual)) && (!soloProduccion || tab.id === 'produccion'))
    : []
  const grupos = GRUPOS_TABS
    .map(g => ({ ...g, tabs: g.ids.flatMap(id => tabsVisibles.filter(t => t.id === id)) }))
    .filter(g => g.tabs.length > 0)
  const subTabs = grupos.find(g => g.tabs.some(t => t.id === activeTab))?.tabs ?? []
  // Galpones vacíos que todavía están en limpieza y desinfección: hasta qué día
  const vacioSanitario: Record<string, string> = {}
  for (const l of cerrados) {
    const g = l.instalacion_id
    if (!g || ocupados.has(g) || !l.vacio_sanitario_hasta || l.vacio_sanitario_hasta <= hoyLocal()) continue
    if (!vacioSanitario[g] || vacioSanitario[g] < l.vacio_sanitario_hasta) vacioSanitario[g] = l.vacio_sanitario_hasta
  }

  function unidadDeLote(l: LoteAves): Unidad {
    const h = hoyPorLote[l.id]
    const postura = h && h.aves ? (h.huevos / h.aves) * 100 : null
    if (l.estado === 'activo') {
      return {
        id: l.id, nombre: l.nombre, estado: 'activo', pct: postura, centro: postura != null ? `${Math.round(postura)}%` : undefined,
        sub: `en postura · ${l.aves_actuales.toLocaleString('es-CO')} aves`, aviso: !h,
      }
    }
    const semana = Math.floor((new Date(hoyLocal() + 'T00:00:00').getTime() - new Date(l.fecha_inicio + 'T00:00:00').getTime()) / (7 * 86_400_000)) + 1
    // En levante el anillo es el camino hacia la postura (si tiene fecha tentativa)
    const total = l.fecha_inicio_postura
      ? Math.max(1, Math.round((new Date(l.fecha_inicio_postura + 'T00:00:00').getTime() - new Date(l.fecha_inicio + 'T00:00:00').getTime()) / (7 * 86_400_000)))
      : null
    return {
      id: l.id, nombre: l.nombre, estado: 'levante', sub: `levante · semana ${semana}`, aviso: !h,
      pct: total ? (semana / total) * 100 : null, centro: `S${semana}`,
    }
  }

  if (fincaLoading) {
    return <div className="p-6 text-gray-500">Cargando...</div>
  }

  if (!fincaActual) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-4xl mb-2"><Ic n="hoja" /></p>
          <p className="text-gray-600">Selecciona una finca para continuar</p>
        </div>
      </div>
    )
  }

  // CB-63: la finca se registra en orden. Los lotes que ya hay siguen abriendo aunque se quede sin alimento
  if (!loadingLotes && !hayAlimento && lotes.length === 0 && cerrados.length === 0) {
    return (
      <div className="flex-1 space-y-4 overflow-auto p-4 md:p-6">
        <h1 className="text-2xl font-medium text-gray-900 md:text-3xl">{nombreSeccion('aves_ponedoras', fincaActual.tipo_produccion)}</h1>
        <AlimentoPrimero />
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-4 overflow-auto p-4 md:space-y-5 md:p-8">
      {/* Encabezado: una sola acción a la vista, lo demás en "Opciones" */}
      <FranjaSeccion corta
        titulo={nombreSeccion('aves_ponedoras', fincaActual.tipo_produccion)}
        detalle={`${fincaActual.nombre} · ${lotes.length} ${lotes.length === 1 ? 'galpón' : 'galpones'} con aves de ${galpones.length}`}
        acciones={<>
          {manejarLotes && galpones.some(g => !ocupados.has(g.id)) && (
            <button onClick={() => abrirRegistrarAves(null)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-yema-400 px-5 text-sm font-semibold text-tinta shadow-lg shadow-black/20 transition-colors hover:bg-yema-300">
              <Ic n="mas" className="size-4" /> Registrar aves
            </button>
          )}
          <MenuAcciones enFranja acciones={[
            manejarLotes && { texto: 'Galpones y finca', icono: 'ajustes', onClick: () => setModalFinca(true) },
            manejarLotes && { texto: 'Importar Excel', icono: 'diario', onClick: () => setImportarPara('nuevo') },
            !soloProduccion && { texto: 'Visitas', icono: 'desinfeccion', onClick: () => setModalVisitas(true) },
            !soloProduccion && cerrados.length > 0 && { texto: `Lotes anteriores (${cerrados.length})`, icono: 'agenda', onClick: () => setVerAnteriores(true) },
            // Los lotes que ya salieron: se abren igual que uno activo, solo para consulta
            ...cerrados.map(l => ({ texto: `Ver ${l.nombre}${l.fecha_fin ? ` · salió ${fechaLarga(l.fecha_fin)}` : ''}`, icono: 'gallina' as const, onClick: () => { setLoteActual(l); setAlertas([]) } })),
          ]} />
        </>}
      />

      {/* Se quedó sin alimento: los lotes siguen, pero no entran aves nuevas */}
      {!loadingLotes && !hayAlimento && manejarLotes && (
        <BandejaAlertas alertas={[{ id: 'sin-alimento', nivel: 'revisar', texto: <><strong>Registra alimento primero.</strong> La finca no tiene alimento: no se pueden registrar aves nuevas.</>, accion: { texto: 'Ir a Alimento', href: '/alimento' } }]} />
      )}

      {/* Los galpones: cada uno con su postura de hoy en el mini anillo */}
      {loadingLotes ? (
        <div className="flex gap-2">{[...Array(3)].map((_, i) => <div key={i} data-slot="skeleton" className="h-[60px] w-44 rounded-2xl" />)}</div>
      ) : (galpones.length > 0 || lotes.length > 0) && (
        <SelectorUnidades
          icono="gallina"
          elegida={loteActual?.id ?? null}
          onElegir={id => {
            const lote = lotes.find(l => l.id === id)
            if (lote) { setLoteActual(lote); setAlertas([]); return }
            // Un galpón vacío: registrar las aves que entran
            if (manejarLotes) abrirRegistrarAves(id)
          }}
          unidades={[
            ...galpones.map((g): Unidad => {
              const l = lotes.find(x => x.instalacion_id === g.id)
              if (!l) {
                const hasta = vacioSanitario[g.id]
                return {
                  id: g.id, nombre: g.nombre, estado: hasta ? 'limpieza' : 'vacio',
                  sub: hasta ? `limpieza hasta ${new Date(hasta + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}` : 'vacío · registrar aves',
                }
              }
              return unidadDeLote(l)
            }),
            ...lotes.filter(l => !l.instalacion_id || !galpones.some(g => g.id === l.instalacion_id)).map(unidadDeLote),
          ]}
        />
      )}

      {esCerrado(loteActual) && loteActual && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700">
          <p><Ic n="agenda" className="mr-1 text-gray-400" />Estás viendo un lote que ya salió: {fechaLarga(loteActual.fecha_inicio)} – {loteActual.fecha_fin ? fechaLarga(loteActual.fecha_fin) : '…'}. Solo consulta.</p>
          {lotes.length > 0 && (
            <button type="button" onClick={() => setLoteActual(lotes[0])} className="text-xs font-medium text-green-800 hover:underline">Volver a los galpones con aves</button>
          )}
        </div>
      )}

      {/* El galpón elegido: sus cifras en una sola tarjeta y sus acciones en un botón */}
      {loteActual && (
        <section className="superficie rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-tinta">{loteActual.nombre}</h2>
              <p className="flex items-center gap-1.5 text-sm text-gray-500">
                <span aria-hidden className={cn('size-2 rounded-full', esCerrado(loteActual) ? 'bg-gray-400' : loteActual.estado === 'activo' ? 'bg-green-600' : 'bg-yema-400')} />
                {[esCerrado(loteActual) ? `Salió el ${loteActual.fecha_fin ? fechaLarga(loteActual.fecha_fin) : '—'}` : loteActual.estado === 'activo' ? 'En postura' : 'Levante',
                  PROPOSITO_LABEL[loteActual.proposito], loteActual.origen_aves].filter(Boolean).join(' · ')}
              </p>
            </div>
            {!esCerrado(loteActual) && (
              <MenuAcciones etiqueta="Acciones del lote" acciones={[
                manejarLotes && { texto: 'Editar datos del lote', icono: 'editar', onClick: () => setEditarRegistro(true) },
                manejarLotes && { texto: 'Cambiar para qué están', icono: 'ciclo', onClick: () => setAccionLote('proposito') },
                manejarLotes && { texto: loteActual.fecha_salida_programada ? 'Cambiar la salida' : 'Programar salida', icono: 'calendario', onClick: () => setCambiarSalida(true) },
                manejarLotes && { texto: 'Trasladar a otro galpón', icono: 'flecha', onClick: () => setAccionLote('traslado') },
                puedeVerCostos && { texto: 'Vender aves', icono: 'recibo', onClick: () => setVenderAves(true) },
              ]} />
            )}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-gray-100 pt-4 md:grid-cols-4">
            {[
              { nombre: esCerrado(loteActual) ? 'Aves alojadas' : 'Aves', valor: (esCerrado(loteActual) ? loteActual.aves_iniciales : loteActual.aves_actuales).toLocaleString('es-CO') },
              { nombre: esCerrado(loteActual) ? 'Semana al salir' : 'Semana de vida', valor: loteActual.fecha_nacimiento ? String(semanaDeVida(loteActual.fecha_nacimiento, esCerrado(loteActual) && loteActual.fecha_fin ? loteActual.fecha_fin : hoyLocal()) ?? '—') : '—' },
              { nombre: 'Línea', valor: loteActual.linea_genetica || '—' },
              { nombre: 'Sale', valor: loteActual.fecha_salida_programada && !esCerrado(loteActual) ? fechaLarga(loteActual.fecha_salida_programada) : '—' },
            ].map(c => (
              <div key={c.nombre} className="min-w-0">
                <dt className="text-xs text-gray-500">{c.nombre}</dt>
                <dd className="font-heading text-xl font-bold break-words text-tinta tabular-nums">{c.valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Alertas del galpón (ambiente, postura, retiro, equipos), en una sola franja */}
      <BandejaAlertas titulo="Alertas del galpón" alertas={alertas.map((a, i) => ({
        id: String(i), nivel: a.tipo === 'danger' ? 'urgente' : 'revisar', texto: a.mensaje,
      }))} />

      {!loteActual && !loadingLotes && (
        <div className="py-16 text-center">
          <p className="mb-3 text-5xl text-gray-300"><Ic n="gallina" /></p>
          {galpones.length === 0 ? (
            <>
              <p className="mb-1 text-xl font-semibold text-gray-700">La finca no tiene galpones</p>
              <p className="mb-5 text-gray-400">Registra tus galpones con su medida y luego las aves que entran a cada uno</p>
              {manejarLotes && (
              <button
                onClick={() => setModalFinca(true)}
                className="rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white transition-colors hover:bg-green-800"
              >
                Registrar galpones
              </button>
              )}
            </>
          ) : (
            <>
              <p className="mb-1 text-xl font-semibold text-gray-700">Ningún galpón tiene aves</p>
              <p className="mb-5 text-gray-400">Registra las aves que entran a uno de tus galpones</p>
              {manejarLotes && (
              <button
                onClick={() => abrirRegistrarAves(null)}
                className="rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white transition-colors hover:bg-green-800"
              >
                Registrar aves
              </button>
              )}
            </>
          )}
        </div>
      )}

      {loteActual && (
        <>
          {/* Tab bar */}
          <div className="space-y-5">
            {/* Cinco grupos en vez de diez pestañas; lo de cada grupo sale debajo */}
            <div className="space-y-2">
              <div className="superficie grid grid-flow-col auto-cols-fr gap-1 rounded-3xl p-1 sm:flex sm:w-fit sm:rounded-full">
                {grupos.map(g => {
                  const activo = g.tabs.some(t => t.id === activeTab)
                  return (
                    <button key={g.label} type="button" onClick={() => { if (!activo) setActiveTab(g.tabs[0].id) }} aria-pressed={activo}
                      className={cn('flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[0.6875rem] font-semibold transition-colors sm:flex-row sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm',
                        activo ? 'bg-monte text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-tinta')}>
                      <Ic n={g.icon} className={cn('size-4', activo ? 'text-yema-400' : 'text-gray-400')} />
                      {g.label}
                    </button>
                  )
                })}
              </div>
              {subTabs.length > 1 && (
                <div className="flex flex-wrap gap-x-5 gap-y-1 px-3">
                  {subTabs.map(t => (
                    <button key={t.id} type="button" onClick={() => setActiveTab(t.id)}
                      className={cn('border-b-2 py-1 text-sm font-medium transition-colors',
                        activeTab === t.id ? 'border-monte text-tinta' : 'border-transparent text-gray-500 hover:text-tinta')}>
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              {activeTab === 'produccion' && (
                <TabProduccion
                  key={loteActual.id}
                  loteActual={loteActual}
                  onLoteUpdated={updated => {
                    fetchLotes()
                    if (updated) setLoteActual(updated)
                  }}
                  onLoteDeleted={() => {
                    setLoteActual(null)
                    fetchLotes()
                  }}
                  onIrAlimento={() => setActiveTab('alimento')}
                  onImportarExcel={() => setImportarPara(loteActual.id)}
                  diaVista={diaPorLote[loteActual.id] ?? null}
                  onDiaVista={d => setDiaPorLote(prev => ({ ...prev, [loteActual.id]: d }))}
                />
              )}
              {/* El alimento de este galpón: su consumo, horarios y balance, sin inventario */}
              {activeTab === 'alimento' && (() => {
                // El mismo día que se mira en Producción: lo de ese día y lo acumulado hasta él
                const hoyStr = hoyLocal()
                const dia = diaPorLote[loteActual.id] ?? null
                const base = esCerrado(loteActual) && loteActual.fecha_fin && loteActual.fecha_fin < hoyStr ? loteActual.fecha_fin : hoyStr
                const hasta = dia && dia <= base ? dia : base
                return (
                  <div className="space-y-5">
                    {hasta !== hoyStr && (
                      <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700">
                        <Ic n="calendario" className="mr-1 text-gray-400" />
                        Mirando el {fechaLarga(hasta)}: lo de ese día y lo acumulado hasta él. Cambia el día en la pestaña Producción.
                      </p>
                    )}
                    {/* Un lote que ya salió no se maneja: solo se analiza lo que comió */}
                    {!esCerrado(loteActual) && (
                      <TabAlimentoAves
                        key={loteActual.id}
                        modo="galpon"
                        lotes={[loteActual]}
                        loteInicialId={loteActual.id}
                        onLoteCambiado={fetchLotes}
                      />
                    )}
                    <AlimentoDelLote key={`${loteActual.id}-${hasta}`} fincaId={fincaActual.id} loteId={loteActual.id} hasta={hasta} />
                  </div>
                )
              })()}
              {activeTab === 'ambiental' && <TabAmbiental loteActual={loteActual} finca={fincaActual} />}
              {activeTab === 'sanitario' && <TabSanitario loteActual={loteActual} onChange={bumpAlertas} />}
              {activeTab === 'equipos' && <TabEquipos loteActual={loteActual} />}
              {activeTab === 'pesajes' && <TabPesajes key={loteActual.id} loteActual={loteActual} />}
              {activeTab === 'semanal' && <TabResumenSemanal key={loteActual.id} loteActual={loteActual} hasta={esCerrado(loteActual) ? loteActual.fecha_fin ?? undefined : undefined} />}
              {activeTab === 'rentabilidad' && puedeVerCostos && <TabRentabilidad key={loteActual.id} loteActual={loteActual} />}
              {(activeTab === 'analisis' || (activeTab === 'estadisticas' && esCerrado(loteActual))) && (
                <AnalisisFinca key={loteActual.id} fincaId={fincaActual.id} loteId={loteActual.id} />
              )}
              {activeTab === 'estadisticas' && !esCerrado(loteActual) && (
                <TableroReportes key={loteActual.id} fincaId={fincaActual.id} fincaNombre={fincaActual.nombre} especies={['aves_ponedoras']}
                  especie="aves_ponedoras" loteId={loteActual.id} verDinero={puedeVerCostos} />
              )}
            </div>
          </div>
        </>
      )}

      {editarRegistro && loteActual && (
        <EditarRegistroLoteModal lote={loteActual} verDinero={puedeVerCostos}
          onClose={() => setEditarRegistro(false)} onGuardado={l => { setLoteActual(l); fetchLotes() }} />
      )}
      {accionLote && loteActual && (
        <AccionesLoteModal accion={accionLote} lote={loteActual} galpones={galpones} ocupados={ocupados}
          onClose={() => setAccionLote(null)} onCambio={l => { setLoteActual(l); fetchLotes() }} />
      )}
      {venderAves && loteActual && fincaActual && (
        <RegistrarVentaAvesModal open={venderAves} onClose={() => setVenderAves(false)} fincaId={fincaActual.id}
          loteInicialId={loteActual.id} nombreLote={() => loteActual.nombre} onGuardado={() => fetchLotes()} />
      )}
      {modalVisitas && fincaActual && <VisitasModal open={modalVisitas} onClose={() => setModalVisitas(false)} fincaId={fincaActual.id} />}
      {loteActual && !esCerrado(loteActual) && cambiarSalida && (
        <CambiarSalidaModal key={loteActual.id} open={cambiarSalida} onClose={() => setCambiarSalida(false)} lote={loteActual}
          onCambiada={l => { setLoteActual(l); fetchLotes() }} />
      )}

      <ImportarExcelModal
        key={importarPara ?? 'cerrado'}
        open={importarPara != null}
        onClose={() => setImportarPara(null)}
        fincaId={fincaActual.id}
        lotes={[...lotes, ...cerrados]}
        galpones={galpones}
        loteInicialId={importarPara && importarPara !== 'nuevo' ? importarPara : null}
        onImportado={async id => {
          await fetchLotes()
          // Se abre el lote que se cargó, con sus datos ya en todas las pestañas
          const { data } = await supabase.from('lotes_aves').select('*').eq('id', id).maybeSingle()
          if (data) { setLoteActual(data); setActiveTab('produccion') }
        }}
      />

      <LotesAnterioresModal open={verAnteriores} onClose={() => setVerAnteriores(false)} lotes={cerrados} />

      <CrearLoteModal
        open={modalNuevoLote}
        onClose={() => { setModalNuevoLote(false); setGalponParaRegistrar(null) }}
        fincaId={fincaActual.id}
        galpones={galpones}
        ocupados={ocupados}
        vacioSanitario={vacioSanitario}
        galponInicialId={galponParaRegistrar}
        onCreated={lote => {
          setLotes(prev => [...prev, lote].sort((a, b) => a.nombre.localeCompare(b.nombre)))
          setLoteActual(lote)
        }}
      />

      <EditarFincaModal
        open={modalFinca}
        onClose={() => setModalFinca(false)}
        finca={fincaActual}
        onUpdated={() => { refetchFinca(); fetchLotes() }}
      />
    </div>
  )
}
