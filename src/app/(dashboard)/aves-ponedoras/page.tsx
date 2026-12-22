'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import AlimentoPrimero from '@/components/agro/aves/AlimentoPrimero'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { cn } from '@/lib/utils'
import { SelectorUnidades, type Unidad } from '@/components/ui/widgets/Selector'
import FranjaSeccion from '@/components/ui/widgets/FranjaSeccion'
import { MenuGrupo } from '@/components/ui/menu-grupo'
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
import MetasLoteModal from '@/components/agro/aves/produccion/MetasLoteModal'
import ConfigurarGalponModal from '@/components/agro/aves/produccion/ConfigurarGalponModal'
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

// CB-168: cada pestaña suelta, a un toque
const TABS: { id: Tab; label: string; icon: NombreIcono }[] = [
  { id: 'produccion', label: 'Producción', icon: 'tendencia' },
  { id: 'semanal', label: 'Resumen semanal', icon: 'resumen' },
  { id: 'pesajes', label: 'Pesajes', icon: 'bascula' },
  { id: 'alimento', label: 'Alimento', icon: 'alimento' },
  { id: 'sanitario', label: 'Sanitario', icon: 'vacuna' },
  { id: 'ambiental', label: 'Ambiental', icon: 'termometro' },
  { id: 'equipos', label: 'Equipos', icon: 'ajustes' },
  { id: 'rentabilidad', label: 'Rentabilidad', icon: 'dinero' },
  // Las gráficas del galpón, con filtro de tiempo (solo de un lote que sigue en la finca)
  { id: 'estadisticas', label: 'Estadísticas', icon: 'grafica' },
  // Indicadores, mejor y peor mes y mortalidad frente a la guía
  { id: 'analisis', label: 'Análisis', icon: 'idea' },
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
  const [configurar, setConfigurar] = useState<'metas' | 'galpon' | null>(null)
  // «Registrar día» del Resumen abre de una vez el formulario
  const [pideRegistro, setPideRegistro] = useState(false)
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
        if (new URLSearchParams(window.location.search).get('registrar') === 'dia') {
          setPideRegistro(true)
          window.history.replaceState(null, '', '/aves-ponedoras')
        }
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
        nuevasAlertas.push({ tipo: 'danger', mensaje: `Temperatura interior: ${fijo(ultimoAmb.temperatura_interior, 1)} °C, crítico desde 30 °C` })
      if (ultimoAmb?.nh3_ppm && ultimoAmb.nh3_ppm > 25)
        nuevasAlertas.push({ tipo: 'danger', mensaje: `NH₃: ${ultimoAmb.nh3_ppm} ppm, supera el límite de 25 ppm` })

      // En las primeras semanas de postura lo normal es estar subiendo: no es alerta
      const semanasPostura = loteActual.estado === 'activo' && loteActual.fecha_inicio_postura
        ? (Date.now() - new Date(loteActual.fecha_inicio_postura + 'T00:00:00').getTime()) / (7 * 86_400_000)
        : 0
      if (semanasPostura > 6 && ultimaProd?.huevos_totales && ultimaProd?.aves_en_dia && ultimaProd.aves_en_dia > 0) {
        const postura = (ultimaProd.huevos_totales / ultimaProd.aves_en_dia) * 100
        if (postura < 70)
          nuevasAlertas.push({ tipo: 'warning', mensaje: `Postura: ${fijo(postura, 1)} %, por debajo del 70 %` })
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
  // Un lote que ya salió no tiene Estadísticas: si estaba abierta, se ve Análisis
  const pestana: Tab = tabsVisibles.some(t => t.id === activeTab) ? activeTab : activeTab === 'estadisticas' ? 'analisis' : 'produccion'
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
        id: l.id, nombre: l.nombre, estado: 'activo', pct: postura, centro: postura != null ? `${Math.round(postura)} %` : undefined,
        sub: `En postura · ${l.aves_actuales.toLocaleString('es-CO')} aves`, aviso: !h,
      }
    }
    const semana = Math.floor((new Date(hoyLocal() + 'T00:00:00').getTime() - new Date(l.fecha_inicio + 'T00:00:00').getTime()) / (7 * 86_400_000)) + 1
    // En levante el anillo es el camino hacia la postura (si tiene fecha tentativa)
    const total = l.fecha_inicio_postura
      ? Math.max(1, Math.round((new Date(l.fecha_inicio_postura + 'T00:00:00').getTime() - new Date(l.fecha_inicio + 'T00:00:00').getTime()) / (7 * 86_400_000)))
      : null
    return {
      id: l.id, nombre: l.nombre, estado: 'levante', sub: `Levante · Semana ${semana}`, aviso: !h,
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
      <div className="space-y-4 p-4 md:p-8">
        <FranjaSeccion corta titulo={nombreSeccion('aves_ponedoras', fincaActual.tipo_produccion)} />
        <AlimentoPrimero />
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4 md:space-y-5 md:p-8">
      {/* Encabezado: todas las acciones a la vista sobre la franja, y los galpones montados encima */}
      <div>
      <FranjaSeccion
        titulo={nombreSeccion('aves_ponedoras', fincaActual.tipo_produccion)}
        detalle={`${lotes.length} ${lotes.length === 1 ? 'galpón' : 'galpones'} con aves de ${galpones.length}`}
        acciones={<>
          {manejarLotes && galpones.some(g => !ocupados.has(g.id)) && (
            <button onClick={() => abrirRegistrarAves(null)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-yema-400 px-5 text-sm font-semibold text-tinta shadow-lg shadow-black/20 transition-colors hover:bg-yema-300">
              <Ic n="mas" className="size-4" /> Registrar aves
            </button>
          )}
          <MenuGrupo estilo="franja" icono="ajustes" texto="Editar galpones" acciones={[
            manejarLotes && { texto: 'Editar galpones', icono: 'ajustes', onClick: () => setModalFinca(true) },
          ]} />
          <MenuGrupo estilo="franja" icono="desinfeccion" texto="Visitas" acciones={[
            !soloProduccion && { texto: 'Visitas', icono: 'desinfeccion', onClick: () => setModalVisitas(true) },
          ]} />
          <MenuGrupo estilo="franja" icono="diario" texto="Datos" acciones={[
            manejarLotes && { texto: 'Importar Excel', icono: 'diario', onClick: () => setImportarPara('nuevo') },
            !soloProduccion && cerrados.length > 0 && { texto: `Lotes anteriores (${cerrados.length})`, icono: 'agenda', onClick: () => setVerAnteriores(true) },
          ]} />
        </>}
      />

      {/* Los galpones: cada uno con su postura de hoy en el mini anillo */}
      <div className="superficie relative -mt-12 rounded-3xl p-2.5">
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
                  sub: hasta ? `Limpieza hasta ${new Date(hasta + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}` : 'Vacío · Registrar aves',
                }
              }
              return unidadDeLote(l)
            }),
            ...lotes.filter(l => !l.instalacion_id || !galpones.some(g => g.id === l.instalacion_id)).map(unidadDeLote),
          ]}
        />
      )}
      </div>
      </div>

      {/* Se quedó sin alimento: los lotes siguen, pero no entran aves nuevas */}
      {!loadingLotes && !hayAlimento && manejarLotes && (
        <BandejaAlertas alertas={[{ id: 'sin-alimento', nivel: 'revisar', texto: <><strong>Registra alimento primero.</strong> La finca no tiene alimento: no se pueden registrar aves nuevas.</>, accion: { texto: 'Ir a Alimento', href: '/alimento' } }]} />
      )}

      {/* Los lotes que ya salieron: se abren igual que uno activo, solo para consulta */}
      {!loadingLotes && cerrados.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-gray-500">Lotes pasados</span>
          {cerrados.map(l => (
            <button key={l.id} type="button" onClick={() => { setLoteActual(l); setAlertas([]) }}
              className={cn('inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                loteActual?.id === l.id ? 'bg-monte text-white' : 'superficie text-tinta hover:bg-gray-50')}>
              <Ic n="agenda" className="size-3.5" /> {l.nombre}
              <span className={cn('font-normal', loteActual?.id === l.id ? 'text-green-100' : 'text-gray-500')}>{l.fecha_inicio_postura ? fechaLarga(l.fecha_inicio_postura).replace(/^\d+ de /, '') : ''}{l.fecha_fin ? ` – ${fechaLarga(l.fecha_fin).replace(/^\d+ de /, '')}` : ''}</span>
            </button>
          ))}
        </div>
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
            {/* CB-166: arriba a la derecha, a la altura del nombre */}
            {!esCerrado(loteActual) && (
            <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:flex-nowrap max-sm:gap-1.5 max-sm:[&_button]:gap-1.5! max-sm:[&_button]:px-3! max-sm:[&_button]:text-[0.8125rem]!">
              <MenuGrupo icono="ajustes" texto="Configurar lote" acciones={[
                manejarLotes && { texto: 'Editar datos del lote', icono: 'editar', onClick: () => setEditarRegistro(true) },
                manejarLotes && { texto: 'Cambiar para qué están', icono: 'ciclo', onClick: () => setAccionLote('proposito') },
                manejarLotes && { texto: 'Configurar galpón', icono: 'ajustes', onClick: () => setConfigurar('galpon') },
                { texto: 'Metas', icono: 'meta', onClick: () => setConfigurar('metas') },
              ]} />
              <MenuGrupo icono="flecha" texto="Movimientos" acciones={[
                manejarLotes && { texto: loteActual.fecha_salida_programada ? 'Cambiar la salida' : 'Programar salida', icono: 'calendario', onClick: () => setCambiarSalida(true) },
                manejarLotes && { texto: 'Trasladar a otro galpón', icono: 'flecha', onClick: () => setAccionLote('traslado') },
                puedeVerCostos && { texto: 'Vender aves', icono: 'recibo', onClick: () => setVenderAves(true) },
              ]} />
            </div>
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
          {esCerrado(loteActual) && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <MenuGrupo icono="meta" texto="Metas" acciones={[{ texto: 'Ver metas', icono: 'meta', onClick: () => setConfigurar('metas') }]} />
            </div>
          )}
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
              <div className="mb-5" />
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
            </>
          )}
        </div>
      )}

      {loteActual && (
        <>
          {/* Tab bar */}
          <div className="space-y-5">
            {/* En el celular se deslizan hacia los lados */}
            <div role="tablist" aria-label="Secciones del galpón" className="superficie flex gap-0.5 overflow-x-auto rounded-3xl p-1.5">
              {tabsVisibles.map(t => {
                const abierta = t.id === pestana
                return (
                  <button key={t.id} type="button" role="tab" aria-selected={abierta}
                    onClick={e => { setActiveTab(t.id); e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }) }}
                    className={cn('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-sm font-semibold whitespace-nowrap transition-colors',
                      abierta ? 'bg-monte text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-tinta')}>
                    <Ic n={t.icon} className={cn('size-4 shrink-0', abierta ? 'text-yema-400' : 'text-monte')} /> {t.label}
                  </button>
                )
              })}
            </div>

            <div>
              {pestana === 'produccion' && (
                <TabProduccion
                  key={loteActual.id}
                  loteActual={loteActual}
                  onLoteUpdated={updated => {
                    fetchLotes()
                    if (updated) setLoteActual(updated)
                  }}
                  onIrAlimento={() => setActiveTab('alimento')}
                  onConfigurar={setConfigurar}
                  abrirRegistro={pideRegistro}
                  onRegistroAbierto={() => setPideRegistro(false)}
                  diaVista={diaPorLote[loteActual.id] ?? null}
                  onDiaVista={d => setDiaPorLote(prev => ({ ...prev, [loteActual.id]: d }))}
                />
              )}
              {/* El alimento de este galpón: su consumo, horarios y balance, sin inventario */}
              {pestana === 'alimento' && (() => {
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
              {pestana === 'ambiental' && <TabAmbiental loteActual={loteActual} finca={fincaActual} />}
              {pestana === 'sanitario' && <TabSanitario loteActual={loteActual} onChange={bumpAlertas} />}
              {pestana === 'equipos' && <TabEquipos loteActual={loteActual} />}
              {pestana === 'pesajes' && <TabPesajes key={loteActual.id} loteActual={loteActual} />}
              {pestana === 'semanal' && <TabResumenSemanal key={loteActual.id} loteActual={loteActual} hasta={esCerrado(loteActual) ? loteActual.fecha_fin ?? undefined : undefined} />}
              {pestana === 'rentabilidad' && puedeVerCostos && <TabRentabilidad key={loteActual.id} loteActual={loteActual} />}
              {pestana === 'estadisticas' && (
                <TableroReportes key={loteActual.id} fincaId={fincaActual.id} fincaNombre={fincaActual.nombre} especies={['aves_ponedoras']}
                  especie="aves_ponedoras" loteId={loteActual.id} verDinero={puedeVerCostos} />
              )}
              {pestana === 'analisis' && <AnalisisFinca key={loteActual.id} fincaId={fincaActual.id} loteId={loteActual.id} />}
            </div>
          </div>
        </>
      )}

      {editarRegistro && loteActual && (
        <EditarRegistroLoteModal lote={loteActual} verDinero={puedeVerCostos}
          onClose={() => setEditarRegistro(false)} onGuardado={l => { setLoteActual(l); fetchLotes() }} />
      )}
      {configurar === 'metas' && loteActual && (
        <MetasLoteModal open onClose={() => setConfigurar(null)} lote={loteActual} soloLectura={esCerrado(loteActual) || !manejarLotes}
          onUpdated={l => { setLoteActual(l); fetchLotes() }} />
      )}
      {loteActual && (
        <ConfigurarGalponModal open={configurar === 'galpon'} onClose={() => setConfigurar(null)} lote={loteActual}
          onUpdated={l => { setLoteActual(l); fetchLotes() }}
          onDeleted={() => { setLoteActual(null); fetchLotes() }} />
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
        soloGalpones
        open={modalFinca}
        onClose={() => setModalFinca(false)}
        finca={fincaActual}
        onUpdated={() => { refetchFinca(); fetchLotes() }}
      />
    </div>
  )
}
