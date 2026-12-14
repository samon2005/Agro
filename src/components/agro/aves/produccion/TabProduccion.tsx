'use client'

import { PlegableMovil } from '@/components/ui/plegable-movil'
import { AccionesResponsive } from '@/components/ui/acciones-responsive'
import type { MetasLote } from '@/lib/registroAves'
import { Widget, Cuadricula, ANCHO, AccionWidget } from '@/components/ui/widgets/Widget'
import { Anillo, BarraMeta, Cifra, MiniBarras, TextoEstado } from '@/components/ui/widgets/Medidores'
import { CalendarioMes } from '@/components/ui/widgets/Calendario'
import { BandejaAlertas } from '@/components/ui/widgets/Alertas'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import RegistrarProduccionModal from './RegistrarProduccionModal'
import ConfigurarGalponModal from './ConfigurarGalponModal'
import MetasLoteModal from './MetasLoteModal'
import { semanaDeVida } from '@/lib/referencias'
import HorariosRecoleccion from './HorariosRecoleccion'
import RevisionCalidadHuevo from './RevisionCalidadHuevo'
import GraficasPostura from './GraficasPostura'
import PrediccionPostura from './PrediccionPostura'
import SugerenciasLote from './SugerenciasLote'
import DiaDelGalpon from './DiaDelGalpon'
import ConfigurarRecoleccionModal from './ConfigurarRecoleccionModal'
import IniciarPosturaModal, { type ConfigPostura } from './IniciarPosturaModal'
import { toast } from 'sonner'
import { estadoPostura } from '@/lib/postura'
import type { Database } from '@/types/database'
import { aFechaLocal } from '@/lib/fechas'
import { consumoVencidoEn, textoConsumoVencido } from '@/lib/vigenciaConsumo'
import { recalcularStockAlimentoAves } from '@/lib/inventario'
import { Ic } from '@/components/ui/icon'
import { useFinca } from '@/components/agro/FincaProvider'
import { preciosDeFinca, hayPrecios } from '@/lib/huevos'
import { useReferencia } from '@/lib/useReferencia'
import { huevosDeMeta, metaDeFecha, NOMBRE_ORIGEN_META } from '@/lib/metasPostura'
import { useBaseFinca } from '@/lib/useBaseFinca'
import { usePermisos } from '@/components/agro/RolProvider'
import { fijo } from '@/lib/numeros'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type ProduccionDiaria = Database['public']['Tables']['produccion_diaria_aves']['Row']
type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']
type EventoClinico = Database['public']['Tables']['eventos_clinicos_aves']['Row']

interface Props {
  loteActual: LoteAves
  onLoteUpdated: (lote?: LoteAves) => void
  onLoteDeleted: () => void
  /** Lleva a la pestaña Alimento del galpón, donde se registra su consumo */
  onIrAlimento?: () => void
  /** Abre la importación de Excel con este lote ya elegido */
  onImportarExcel?: () => void
  /** El día que se mira, compartido con las otras pestañas del galpón (null = hoy o el último día) */
  diaVista?: string | null
  onDiaVista?: (dia: string | null) => void
}

const MS_DIA = 24 * 60 * 60 * 1000

function cop(n: number) {
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
}

const CAUSAS_LABEL: Record<string, string> = {
  'Marek': 'Marek', 'Newcastle': 'Newcastle', 'Bronquitis': 'Bronquitis',
  'Gumboro': 'Gumboro', 'Laringotraqueitis': 'Laringotraqueítis',
  'Coccidiosis': 'Coccidiosis', 'Micoplasmosis': 'Micoplasmosis',
  'Accidente': 'Accidente', 'Estrés calórico': 'Estrés calórico', 'Otra': 'Otra'
}

const TIPO_EVENTO_LABEL: Record<string, string> = {
  respiratorio: 'Respiratorio', locomotor: 'Locomotor', digestivo: 'Digestivo',
  reproductivo: 'Reproductivo', nervioso: 'Nervioso', piel: 'Piel / Plumas',
  otro: 'Otro',
}

export default function TabProduccion({ loteActual, onLoteUpdated, onLoteDeleted, onIrAlimento, onImportarExcel, diaVista: diaVistaDado, onDiaVista }: Props) {
  const { fincaActual } = useFinca()
  const supabase = createClient()
  const [registros, setRegistros] = useState<ProduccionDiaria[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)
  const [metasOpen, setMetasOpen] = useState(false)
  const [iniciarPosturaOpen, setIniciarPosturaOpen] = useState(false)
  const [registroEditar, setRegistroEditar] = useState<ProduccionDiaria | null>(null)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<string | null>(null)
  const [tipoAlimentoActivo, setTipoAlimentoActivo] = useState<TipoAlimento | null>(null)
  const [eventosClinicos, setEventosClinicos] = useState<EventoClinico[]>([])
  const [hayAlimentoRegistrado, setHayAlimentoRegistrado] = useState(true)
  const [guardandoSinNovedades, setGuardandoSinNovedades] = useState(false)
  const [modalRecoleccionObligatoria, setModalRecoleccionObligatoria] = useState(false)
  // Huevos y muertes de toda la vida del lote (el historial solo trae los últimos 60 días)
  // Huevos y muertes de cada día del lote, para sumar hasta el día que se mira
  const [acumulables, setAcumulables] = useState<{ dias: { fecha: string; huevos: number; muertes: number }[]; eventos: { fecha: string; aves: number }[] }>({ dias: [], eventos: [] })
  // El día que se está mirando: hoy, o uno anterior elegido en el calendario
  const [diaPropio, setDiaPropio] = useState<string | null>(null)
  const diaVista = diaVistaDado !== undefined ? diaVistaDado : diaPropio
  const setDiaVista = onDiaVista ?? setDiaPropio
  // La fecha con que se abre "Registrar día" cuando se mira un día pasado sin registro
  const [fechaNueva, setFechaNueva] = useState<string | null>(null)
  const guia = useReferencia(loteActual.referencia_id)
  // La tabla base de la finca: la meta de una semana sin meta propia sale de ella antes que de la guía
  const base = useBaseFinca()
  const [verTodoHistorial, setVerTodoHistorial] = useState(false)

  const fetchRegistros = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('produccion_diaria_aves')
      .select('*')
      .eq('lote_id', loteActual.id)
      .order('fecha', { ascending: false })
      // Todo el ciclo (no solo los últimos días): así el calendario y el historial
      // muestran también los días anteriores que se carguen
      .limit(1000)
    setRegistros(data ?? [])
    const [{ data: todos }, { data: eventos }] = await Promise.all([
      supabase.from('produccion_diaria_aves').select('fecha, huevos_totales, muertes').eq('lote_id', loteActual.id),
      supabase.from('eventos_clinicos_aves').select('fecha, aves_muertas, origen').eq('lote_id', loteActual.id),
    ])
    // La mortalidad acumulada cuenta las muertes del día y las de los eventos clínicos:
    // ambas descuentan aves del galpón. Los de origen "mortalidad" son el reflejo de
    // las del día, así que no se cuentan dos veces.
    setAcumulables({
      dias: (todos ?? []).map(r => ({ fecha: r.fecha, huevos: r.huevos_totales ?? 0, muertes: r.muertes ?? 0 })),
      eventos: (eventos ?? []).filter(ev => ev.origen !== 'mortalidad').map(ev => ({ fecha: ev.fecha, aves: ev.aves_muertas ?? 0 })),
    })
    setLoading(false)
  }, [loteActual.id, supabase])

  const fetchEventosClinicos = useCallback(async () => {
    const { data } = await supabase
      .from('eventos_clinicos_aves')
      .select('*')
      .eq('lote_id', loteActual.id)
      .order('fecha', { ascending: false })
      .limit(60)
    setEventosClinicos(data ?? [])
  }, [loteActual.id, supabase])

  useEffect(() => {
    if (!loteActual.alimento_activo_id) { setTipoAlimentoActivo(null); return }
    supabase.from('tipos_alimento_aves').select('*').eq('id', loteActual.alimento_activo_id).maybeSingle()
      .then(({ data }) => setTipoAlimentoActivo(data ?? null))
  }, [loteActual.alimento_activo_id, supabase])

  // El aviso es por galpón: mira si ESTE lote ya tiene alimento asignado, no si la
  // finca tiene catálogo. Así también sale en los galpones creados después del primero.
  useEffect(() => {
    setHayAlimentoRegistrado(loteActual.alimento_activo_id != null && loteActual.consumo_activo_kg != null)
  }, [loteActual.alimento_activo_id, loteActual.consumo_activo_kg])

  useEffect(() => { fetchRegistros() }, [fetchRegistros])
  useEffect(() => { fetchEventosClinicos() }, [fetchEventosClinicos])

  async function eliminarRegistro(r: ProduccionDiaria) {
    if (confirmandoEliminar !== r.id) { setConfirmandoEliminar(r.id); return }
    setConfirmandoEliminar(null)

    // Los eventos clínicos que se registraron con este día se van con él (la base
    // los borra en cascada), así que primero se mira cuántas aves aportaban.
    const { data: eventosDelDia } = await supabase
      .from('eventos_clinicos_aves')
      .select('aves_muertas')
      .eq('produccion_id', r.id)
    const muertasEventos = (eventosDelDia ?? []).reduce((s, ev) => s + (ev.aves_muertas ?? 0), 0)

    const { error } = await supabase.from('produccion_diaria_aves').delete().eq('id', r.id)
    if (error) { toast.error('Error al eliminar el registro'); return }

    const devolver = r.muertes + muertasEventos
    if (devolver > 0) {
      await supabase.from('lotes_aves').update({ aves_actuales: loteActual.aves_actuales + devolver }).eq('id', loteActual.id)
    }
    // Los huevos de ese día salen solos del inventario: la base rehace el saldo del galpón
    // Si ese día se había registrado un consumo, el vigente vuelve a ser el anterior
    if (Number(r.alimento_kg) > 0) {
      const { data: anterior } = await supabase
        .from('produccion_diaria_aves')
        .select('tipo_alimento_id, alimento_kg')
        .eq('lote_id', loteActual.id)
        .gt('alimento_kg', 0)
        .order('fecha', { ascending: false })
        .limit(1)
        .maybeSingle()
      await supabase.from('lotes_aves').update({
        alimento_activo_id: anterior?.tipo_alimento_id ?? loteActual.alimento_activo_id,
        consumo_activo_kg: anterior ? Number(anterior.alimento_kg) : null,
      }).eq('id', loteActual.id)
    }

    // Ese día ya no se comió: el stock de alimento vuelve a cuadrar solo
    await recalcularStockAlimentoAves(supabase, loteActual.finca_id)

    toast.success(muertasEventos > 0 || eventosDelDia?.length
      ? 'Día eliminado junto con su evento clínico'
      : 'Registro eliminado')
    fetchRegistros()
    fetchEventosClinicos()
    onLoteUpdated()
  }

  /** Un día antes o después (AAAA-MM-DD) */
  const moverDia = (f: string, n: number) => aFechaLocal(new Date(new Date(f + 'T00:00:00').getTime() + n * 86_400_000))
  const hoyDate = new Date()
  const hoyStr = aFechaLocal(hoyDate)
  // El día que se mira: hoy, o el que se eligió en el calendario. Solo cuenta
  // como "hoy" el registro que sea realmente de la fecha de hoy: al pasar la
  // medianoche el contador arranca de nuevo en 0.
  // Un lote que ya salió se mira desde su último día; uno activo, desde hoy
  const cerrado = loteActual.estado === 'finalizado' || loteActual.estado === 'vendido'
  const diaBase = cerrado && loteActual.fecha_fin && loteActual.fecha_fin < hoyStr ? loteActual.fecha_fin : hoyStr
  const fechaVista = diaVista && diaVista <= diaBase ? diaVista : diaBase
  const esHoy = fechaVista === hoyStr
  const fechaCorta = new Date(fechaVista + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
  /** "hoy" o "del 10 nov", para los títulos */
  const delDia = esHoy ? 'hoy' : `del ${fechaCorta}`
  const hoy = registros.find(r => r.fecha === fechaVista)

  // ── Todo como si hoy fuera el día que se mira ──
  // Los registros vienen del más nuevo al más viejo: estos son los de ese día hacia atrás
  const hastaElDia = registros.filter(r => r.fecha <= fechaVista)
  const ultimos30 = hastaElDia.slice(0, 30)
  /** Todos los huevos del lote (para saber cuándo volver a cargar los cuadros que dependen de ellos) */
  const huevosAcumulados = acumulables.dias.reduce((s, d) => s + d.huevos, 0)
  const huevosHasta = acumulables.dias.reduce((s, d) => s + (d.fecha <= fechaVista ? d.huevos : 0), 0)
  const mortAcum = acumulables.dias.reduce((s, d) => s + (d.fecha <= fechaVista ? d.muertes : 0), 0)
    + acumulables.eventos.reduce((s, e) => s + (e.fecha <= fechaVista ? e.aves : 0), 0)
  // Las aves de ese día: las del registro; si no hay, las del último día anotado antes; si no, las que entraron menos las muertas
  const avesDelDia = esHoy && !cerrado ? loteActual.aves_actuales
    : hoy?.aves_en_dia ?? hastaElDia.find(r => r.aves_en_dia)?.aves_en_dia ?? Math.max(0, loteActual.aves_iniciales - mortAcum)

  const posturaHoy = hoy && hoy.aves_en_dia && hoy.aves_en_dia > 0
    ? ((hoy.huevos_totales / hoy.aves_en_dia) * 100).toFixed(1)
    : null

  const totalHuevos30 = ultimos30.reduce((s, r) => s + r.huevos_totales, 0)
  const totalAlimento30 = ultimos30.reduce((s, r) => s + Number(r.alimento_kg), 0)
  // HAA (huevos por ave alojada): todos los huevos del lote ÷ las aves que entraron al galpón
  // Las aves alojadas en postura: las del primer día de postura (con levante, las pollitas vendidas no cuentan)
  const avesAlojadasPostura = (loteActual.fecha_inicio_postura
    ? [...registros].reverse().find(r => r.fecha >= loteActual.fecha_inicio_postura! && r.aves_en_dia)?.aves_en_dia
    : null) ?? loteActual.aves_iniciales
  const haa = avesAlojadasPostura > 0 && huevosHasta > 0
    ? (huevosHasta / avesAlojadasPostura).toFixed(1)
    : null
  void totalAlimento30

  const mortPct = loteActual.aves_iniciales > 0
    ? ((mortAcum / loteActual.aves_iniciales) * 100).toFixed(1)
    : '0.0'

  // ── Ciclo de postura ──
  // La meta es la de la semana del día que se mira (lib/metasPostura): la propia,
  // la de la guía o la de pico. Sin meta no hay contra qué medir: las pérdidas
  // no se inventan con un 90 % supuesto.
  const metaDia = metaDeFecha(loteActual, fechaVista, guia, base)
  const hayMetaPostura = metaDia != null
  const metaPostura = metaDia?.pct ?? 90
  const origenMeta = metaDia ? NOMBRE_ORIGEN_META[metaDia.origen] : NOMBRE_ORIGEN_META.pico
  // El ciclo se cuenta hasta el día que se mira (hoy, un día elegido o el último de un lote que salió)
  const estadoPosturaHoy = estadoPostura(loteActual.fecha_inicio_postura, fechaVista)
  const semanaPostura = estadoPosturaHoy.iniciada ? estadoPosturaHoy.semana : null
  const inicioSemanaActual = estadoPosturaHoy.iniciada ? estadoPosturaHoy.inicioSemana : null
  const finSemanaActual = estadoPosturaHoy.iniciada ? estadoPosturaHoy.finSemana : null
  const semanasFaltantesPostura = !estadoPosturaHoy.iniciada ? estadoPosturaHoy.semanasFaltantes : null
  /** Mientras el galpón esté en preparación no se muestra nada de huevos. */
  const enPostura = loteActual.estado !== 'preparacion'

  // Si la fecha tentativa de postura ya pasó y el galpón sigue en preparación, está
  // atrasado: no es "semana de postura", porque la postura todavía no ha empezado.
  const diasAtraso = !enPostura && loteActual.fecha_inicio_postura && loteActual.fecha_inicio_postura < hoyStr
    ? Math.floor((hoyDate.getTime() - new Date(loteActual.fecha_inicio_postura + 'T00:00:00').getTime()) / MS_DIA)
    : 0
  const textoAtraso = diasAtraso >= 7
    ? `${Math.floor(diasAtraso / 7)} semana${Math.floor(diasAtraso / 7) === 1 ? '' : 's'}`
    : `${diasAtraso} día${diasAtraso === 1 ? '' : 's'}`

  // Un galpón nuevo no puede registrar días hasta tener alimento y consumo definidos.
  const tieneAlimento = loteActual.alimento_activo_id != null
  // Un consumo en cero no cuenta: el galpón tiene que tener lo que come al día
  const tieneConsumo = Number(loteActual.consumo_activo_kg ?? 0) > 0
  // CB-64: el día que se va a registrar tiene que caer dentro de un consumo vigente
  // (manda esa fecha, no la de hoy). Un día que ya está registrado se puede corregir.
  const { manejarLotes: cambiaConsumo } = usePermisos()
  const consumoVencido = loading || hoy ? null : consumoVencidoEn(registros, fechaVista)
  const tieneLoQueCome = tieneAlimento && tieneConsumo
  const listoParaRegistrar = tieneLoQueCome && !consumoVencido
  const faltaParaRegistrar = consumoVencido && tieneLoQueCome ? textoConsumoVencido(consumoVencido, cambiaConsumo)
    : !tieneAlimento
    ? 'Primero registra el alimento y el consumo del galpón en su pestaña Alimento.'
    : !tieneConsumo
      ? 'Falta registrar el consumo diario del galpón en su pestaña Alimento.'
      : ''
  let fechaFinEstimada: Date | null = null
  if (loteActual.fecha_inicio_postura && loteActual.semanas_ciclo_postura) {
    const inicio = new Date(loteActual.fecha_inicio_postura + 'T00:00:00')
    fechaFinEstimada = new Date(inicio.getTime() + loteActual.semanas_ciclo_postura * 7 * MS_DIA)
  }

  // ── Precio por tamaño de huevo: rige el de la finca; si aún no hay, el viejo del galpón ──
  const deFinca = preciosDeFinca(fincaActual)
  const precios = hayPrecios(deFinca)
    ? deFinca
    : { c: loteActual.precio_huevo_c, b: loteActual.precio_huevo_b, a: loteActual.precio_huevo_a, aa: loteActual.precio_huevo_aa, aaa: loteActual.precio_huevo_aaa, jumbo: loteActual.precio_huevo_jumbo }
  const preciosTamano = [precios.c, precios.b, precios.a, precios.aa, precios.aaa, precios.jumbo].filter((p): p is number => p != null && p > 0)
  const precioPromedio = preciosTamano.length > 0
    ? preciosTamano.reduce((s, p) => s + p, 0) / preciosTamano.length
    : (loteActual.precio_huevo ?? 0)

  function valorHuevosDia(r: ProduccionDiaria | undefined) {
    if (!r) return 0
    return (r.huevos_c ?? 0) * (precios.c ?? 0)
      + r.huevos_b * (precios.b ?? 0)
      + r.huevos_a * (precios.a ?? 0)
      + r.huevos_aa * (precios.aa ?? 0)
      + r.huevos_aaa * (precios.aaa ?? 0)
      + r.huevos_jumbo * (precios.jumbo ?? 0)
  }
  const ingresoHoy = valorHuevosDia(hoy)

  // ── Huevos perdidos por postura bajo la meta (últimos 30 días) ──
  let huevosPerdidos30 = 0
  for (const r of ultimos30) {
    const metaR = metaDeFecha(loteActual, r.fecha, guia, base)
    if (!r.aves_en_dia || !metaR) continue
    const esperados = r.aves_en_dia * (metaR.pct / 100)
    huevosPerdidos30 += Math.max(0, esperados - r.huevos_totales)
  }
  const valorPerdido30 = huevosPerdidos30 * precioPromedio
  const perdidaHoy = hayMetaPostura && hoy && hoy.aves_en_dia
    ? Math.max(0, hoy.aves_en_dia * (metaPostura / 100) - hoy.huevos_totales)
    : 0
  const valorPerdidoHoy = perdidaHoy * precioPromedio
  const excedenteHoy = hayMetaPostura && hoy && hoy.aves_en_dia
    ? Math.max(0, hoy.huevos_totales - hoy.aves_en_dia * (metaPostura / 100))
    : 0
  const diffPuntosHoy = hayMetaPostura && posturaHoy ? Number(posturaHoy) - metaPostura : null

  // ── Alimento: costo y bultos del consumo activo (persiste hasta que se cambie) ──
  const precioGramo = loteActual.precio_gramo_alimento ?? 0
  const pesoBulto = tipoAlimentoActivo?.peso_bulto_kg ?? loteActual.peso_bulto_alimento_kg ?? 40
  // Hoy rige el consumo activo; un día pasado, el que había ese día
  const consumoActivoKg = esHoy && !cerrado
    ? (loteActual.consumo_activo_kg != null ? Number(loteActual.consumo_activo_kg) : 0)
    : (Number(hoy?.alimento_kg) || consumoQueRegia(fechaVista) || 0)
  const bultosHoy = consumoActivoKg > 0 ? consumoActivoKg / pesoBulto : 0
  const costoAlimentoHoy = tipoAlimentoActivo?.precio_bulto
    ? bultosHoy * tipoAlimentoActivo.precio_bulto
    : consumoActivoKg * 1000 * precioGramo
  const kgTotalHoy = consumoActivoKg > 0 ? consumoActivoKg : null
  const gramosGallinaHoy = consumoActivoKg > 0 && avesDelDia > 0
    ? (consumoActivoKg * 1000) / avesDelDia
    : null

  // ── Densidad ──
  const densidad = loteActual.area_galpon_m2 && loteActual.area_galpon_m2 > 0
    ? (avesDelDia / loteActual.area_galpon_m2).toFixed(1)
    : null

  // ── Meta de huevos diaria ──
  // La meta en huevos sale de las aves del día × el % de la semana: nunca se escribe
  const metaHuevosDiaria = hayMetaPostura ? huevosDeMeta(hoy?.aves_en_dia ?? loteActual.aves_actuales, metaPostura) : null
  const cumplimientoMeta = hoy && metaHuevosDiaria
    ? ((hoy.huevos_totales / metaHuevosDiaria) * 100).toFixed(0)
    : null

  // ── Estado del lote: preparación (levante) vs activo (en postura) ──
  const semanasEnGalpon = Math.max(0, Math.floor(
    (new Date(fechaVista + 'T00:00:00').getTime() - new Date(loteActual.fecha_inicio + 'T00:00:00').getTime()) / (7 * MS_DIA)
  ))

  /** Registra el día con el consumo vigente y su costo, sin pedir nada más. */
  async function registrarDiaSinNovedades() {
    if (!listoParaRegistrar) { toast.error(faltaParaRegistrar); return }
    setGuardandoSinNovedades(true)
    // Un día pasado se registra con el consumo que regía ese día, no con el de hoy
    const delDia = esHoy ? null : registros.filter(r => r.fecha <= fechaVista && Number(r.alimento_kg) > 0)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
    const consumo = Number(delDia?.alimento_kg ?? loteActual.consumo_activo_kg ?? 0)
    const { data: existente } = await supabase
      .from('produccion_diaria_aves')
      .select('id')
      .eq('lote_id', loteActual.id)
      .eq('fecha', fechaVista)
      .maybeSingle()
    // Un día pasado que ya tiene registro se edita desde el historial, no se pisa
    if (existente && !esHoy) {
      setGuardandoSinNovedades(false)
      toast.error(`El ${fechaCorta} ya está registrado: edítalo en "Lo de ese día"`)
      return
    }

    const payload = {
      alimento_kg: consumo,
      tipo_alimento_id: delDia?.tipo_alimento_id ?? loteActual.alimento_activo_id,
      muertes: 0,
    }
    const { error } = existente
      ? await supabase.from('produccion_diaria_aves').update(payload).eq('id', existente.id)
      : await supabase.from('produccion_diaria_aves').insert({
          ...payload, lote_id: loteActual.id, finca_id: loteActual.finca_id, fecha: fechaVista,
        })

    setGuardandoSinNovedades(false)
    if (error) { toast.error('Error al registrar el día'); return }
    toast.success(`Día sin novedades: ${consumo} kg de alimento${costoAlimentoHoy > 0 ? ` · ${cop(costoAlimentoHoy)}` : ''}`)
    fetchRegistros()
    onLoteUpdated()
  }

  /**
   * Arranque de postura: activa el lote, deja puestos los requerimientos de
   * producción y encadena los horarios de recolección con el registro del día.
   */
  function abrirInicioPostura() {
    if (!tieneLoQueCome) { toast.error(faltaParaRegistrar); return }
    setIniciarPosturaOpen(true)
  }

  async function marcarInicioPostura(config: ConfigPostura) {
    const { data, error } = await supabase
      .from('lotes_aves')
      .update({
        estado: 'activo',
        fecha_inicio_postura: config.fecha_inicio_postura,
        semanas_ciclo_postura: config.semanas_ciclo_postura,
        meta_postura_pct: config.meta_postura_pct,
        meta_huevos_diaria: config.meta_huevos_diaria,
        fecha_salida_programada: config.fecha_salida_programada,
        pct_inicio_postura: config.pct_inicio_postura,
        semana_pico_esperada: config.semana_pico_esperada,
        peso_huevo_esperado_g: config.peso_huevo_esperado_g,
        peso_aves_inicio_postura_g: config.peso_aves_inicio_postura_g,
      })
      .eq('id', loteActual.id)
      .select()
      .single()
    if (error) { toast.error('Error al actualizar el lote'); return }
    setIniciarPosturaOpen(false)

    // Los requerimientos de producción se ponen solos: en preparación estaban en
    // cero porque el ave no ponía; al arrancar la postura ya necesita el aporte
    // extra por huevo.
    const { data: reqExistente } = await supabase
      .from('requerimientos_nutricionales_aves')
      .select('id, prod_proteina_g')
      .eq('lote_id', loteActual.id)
      .order('vigente_desde', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!reqExistente || Number(reqExistente.prod_proteina_g) === 0) {
      await supabase.from('requerimientos_nutricionales_aves').insert({
        lote_id: loteActual.id,
        finca_id: loteActual.finca_id,
        vigente_desde: hoyStr,
        mant_proteina_g: 9, mant_calcio_g: 0.3, mant_fosforo_g: 0.25, mant_grasa_g: 1.5,
        prod_proteina_g: 4.2, prod_calcio_g: 3.8, prod_fosforo_g: 0.45, prod_grasa_g: 1.0,
      })
      toast.success('Requerimientos de producción cargados para la postura')
    }

    toast.success('Lote marcado como activo en producción')
    onLoteUpdated(data)
    // Primero los horarios de recolección, y al guardarlos se abre el registro del día
    setModalRecoleccionObligatoria(true)
  }

  function formatDate(d: string) {
    return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })
  }

  // ── Agrupación semanal del historial (separador cada 7 días) ──
  // En preparación la fecha de postura es solo tentativa: las semanas cuentan desde la entrada
  const origenSemanas = (enPostura ? loteActual.fecha_inicio_postura : null) ?? loteActual.fecha_inicio
  const origenSemanasDate = new Date(origenSemanas + 'T00:00:00')
  function semanaDeFecha(fecha: string) {
    const d = new Date(fecha + 'T00:00:00')
    return Math.floor((d.getTime() - origenSemanasDate.getTime()) / (7 * MS_DIA))
  }

  // El consumo rige hasta que se cambie: un día sin consumo propio hereda el del
  // último día que sí lo tuvo, para que el historial no muestre huecos.
  const consumoEfectivoPorFecha = new Map<string, number>()
  {
    const porFechaAsc = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha))
    let ultimo = 0
    for (const r of porFechaAsc) {
      const propio = Number(r.alimento_kg) || 0
      if (propio > 0) ultimo = propio
      consumoEfectivoPorFecha.set(r.fecha, ultimo)
    }
  }

  // Los eventos de origen "mortalidad" son el reflejo de las muertes del día, que ya
  // salen en su propia fila: si se mostraran otra vez quedarían duplicadas. Solo se
  // listan los clínicos, y cada uno va en su propia fila, aparte de las muertes.
  // Días en que el consumo cambió respecto al anterior: en el historial llevan una marca
  const cambiosConsumo = new Map<string, number | null>()
  {
    const asc = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha))
    let previo: number | null = null
    for (const r of asc) {
      const propio = Number(r.alimento_kg) || 0
      if (propio > 0) {
        if (previo === null || Math.abs(propio - previo) > 0.001) cambiosConsumo.set(r.fecha, previo)
        previo = propio
      }
    }
  }

  const eventosVisibles = eventosClinicos.filter(ev => ev.origen !== 'mortalidad')
  const eventosPorFecha = new Map<string, EventoClinico[]>()
  for (const ev of eventosVisibles) {
    const lista = eventosPorFecha.get(ev.fecha) ?? []
    lista.push(ev)
    eventosPorFecha.set(ev.fecha, lista)
  }

  /** El consumo que regía un día: el del último registro con alimento hasta esa fecha. */
  function consumoQueRegia(fecha: string): number | null {
    const previo = registros.filter(r => r.fecha <= fecha && Number(r.alimento_kg) > 0).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
    return previo ? Number(previo.alimento_kg) : null
  }
  /** Registrar el día que se está mirando (hoy o uno pasado sin registro) */
  function registrarDiaVisto() {
    setRegistroEditar(null)
    setFechaNueva(esHoy ? null : fechaVista)
    setModalOpen(true)
  }
  function editarDiaVisto() {
    if (!hoy) return
    setFechaNueva(null)
    setRegistroEditar(hoy)
    setModalOpen(true)
  }

  type FilaHistorial =
    | { tipo: 'separador'; key: string; inicio: Date; fin: Date; etiquetaSemana: string; totalAlimento: number; mortalidad: number }
    | { tipo: 'hito'; key: string; etiqueta: string; fecha: string; color: 'azul' | 'verde' }
    | { tipo: 'dato'; key: string; registro: ProduccionDiaria; eventos: EventoClinico[] }

  /** Qué semana es la del separador: de preparación mientras no haya postura, de postura después. */
  function etiquetaDeSemana(fechaInicioSemana: Date): string {
    const fechaStr = aFechaLocal(fechaInicioSemana)
    const est = estadoPostura(enPostura ? loteActual.fecha_inicio_postura : null, fechaStr)
    if (est.iniciada) return `Semana ${est.semana} de postura`
    const semanasDesdeEntrada = Math.floor(
      (fechaInicioSemana.getTime() - new Date(loteActual.fecha_inicio + 'T00:00:00').getTime()) / (7 * MS_DIA)
    )
    return `Semana ${Math.max(1, semanasDesdeEntrada + 1)} de preparación`
  }

  // Una fila por día. El evento clínico de ese día va dentro de la misma fila, en un
  // cuadro aparte con sus afectadas y sus muertas, para no partir el día en dos.
  const registroPorFecha = new Map(registros.map(r => [r.fecha, r]))
  const fechasHistorial = [...new Set(registros.map(r => r.fecha))].sort((a, b) => b.localeCompare(a))

  const filasHistorial: FilaHistorial[] = []
  let semanaAnterior: number | null = null
  for (const fecha of fechasHistorial) {
    const semana = semanaDeFecha(fecha)
    if (semana !== semanaAnterior) {
      const grupo = registros.filter(x => semanaDeFecha(x.fecha) === semana)
      // El alimento de la semana usa el consumo vigente de cada día, no solo los
      // días que tienen consumo propio: si no se cambió, sigue siendo el mismo.
      const totalAlimento = grupo.reduce((s, x) => s + (consumoEfectivoPorFecha.get(x.fecha) ?? 0), 0)
      // La mortalidad de la semana suma las muertes del día y las de los eventos
      // clínicos, que son aparte, para que cuadre con las filas de abajo.
      const mortalidad = grupo.reduce((s, x) => s + x.muertes, 0)
        + eventosVisibles
          .filter(ev => semanaDeFecha(ev.fecha) === semana)
          .reduce((s, ev) => s + (ev.aves_muertas ?? 0), 0)
      const inicio = new Date(origenSemanasDate.getTime() + semana * 7 * MS_DIA)
      const fin = new Date(inicio.getTime() + 6 * MS_DIA)
      filasHistorial.push({
        tipo: 'separador', key: `sep-${semana}`, inicio, fin,
        etiquetaSemana: etiquetaDeSemana(inicio), totalAlimento, mortalidad,
      })
      semanaAnterior = semana
    }
    const registro = registroPorFecha.get(fecha)
    if (registro) {
      filasHistorial.push({ tipo: 'dato', key: registro.id, registro, eventos: eventosPorFecha.get(fecha) ?? [] })
    }
  }

  // Hito de inicio de postura: separa la preparación de la producción.
  if (loteActual.fecha_inicio_postura && enPostura) {
    const fechaPostura = loteActual.fecha_inicio_postura
    const idx = filasHistorial.findIndex(f =>
      (f.tipo === 'dato' && f.registro.fecha < fechaPostura) ||
      (f.tipo === 'separador' && aFechaLocal(f.inicio) < fechaPostura)
    )
    const hito: FilaHistorial = {
      tipo: 'hito', key: 'hito-postura', color: 'verde',
      etiqueta: 'Inicio de postura', fecha: fechaPostura,
    }
    if (idx === -1) filasHistorial.push(hito)
    else filasHistorial.splice(idx, 0, hito)
  }

  // Y al final del todo, el día en que el lote entró al galpón.
  filasHistorial.push({
    tipo: 'hito', key: 'hito-entrada', color: 'azul',
    etiqueta: 'Entrada al galpón', fecha: loteActual.fecha_inicio,
  })

  // ── Vista ──
  // Los últimos 14 días a la vista; el resto, a un clic
  const totalDias = filasHistorial.filter(f => f.tipo === 'dato').length
  const filasVisibles: FilaHistorial[] = (() => {
    if (verTodoHistorial || totalDias <= 14) return filasHistorial
    const out: FilaHistorial[] = []
    let n = 0
    for (const f of filasHistorial) {
      if (f.tipo === 'dato') { if (n >= 14) break; n++ }
      out.push(f)
    }
    return out
  })()
  const ultimos14 = hastaElDia.slice(0, 14).reverse()
  const etiquetaDia = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
  const valoresCalendario = new Map(registros.map(r => [r.fecha, enPostura ? r.huevos_totales : (consumoEfectivoPorFecha.get(r.fecha) ?? 0)]))
  const diasConEvento = new Set(eventosVisibles.map(ev => ev.fecha))
  const viabilidad = loteActual.aves_iniciales > 0 ? 100 - Number(mortPct) : null
  const semanasCiclo = loteActual.semanas_ciclo_postura ?? null
  const semanasHastaPostura = semanasFaltantesPostura != null ? semanasEnGalpon + 1 + semanasFaltantesPostura : null
  // Levante y venta: el camino es hacia la venta de las pollas, no hacia la postura
  // CB-101: la misma semana de la guía que usa toda la app
  const semanaVidaLevante = semanaDeVida(loteActual.fecha_nacimiento, fechaVista)
  const diasParaVenta = loteActual.fecha_salida_programada
    ? Math.round((new Date(loteActual.fecha_salida_programada + 'T00:00:00').getTime() - new Date(fechaVista + 'T00:00:00').getTime()) / MS_DIA)
    : null
  const semanasHastaVenta = loteActual.fecha_salida_programada
    ? Math.max(1, Math.ceil((new Date(loteActual.fecha_salida_programada + 'T00:00:00').getTime() - new Date(loteActual.fecha_inicio + 'T00:00:00').getTime()) / (7 * MS_DIA)))
    : null
  const botonAlimento = onIrAlimento
    ? { texto: 'Registrar alimento', onClick: onIrAlimento }
    : { texto: 'Registrar alimento', href: `/alimento?lote=${loteActual.id}` }
  const n1 = (v: number) => v.toLocaleString('es-CO', { maximumFractionDigits: 1 })
  // Configurar el galpón y cargar Excel es del administrador y del zootecnista (lib/roles)
  const puede = usePermisos()
  const { manejarLotes } = puede
  const definirMeta = (texto: string) => manejarLotes ? (
    <button type="button" onClick={() => setConfigOpen(true)} className="font-medium text-green-700 hover:underline">{texto} →</button>
  ) : <span className="font-medium text-gray-700">{texto} (pídeselo al administrador)</span>

  return (
    <div className="space-y-4">
      {/* Acciones del día, juntas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{enPostura ? `Producción ${delDia}` : 'Preparación del lote'}</h2>
          <p className="flex flex-wrap items-center gap-1 text-xs text-gray-400">
            <button type="button" onClick={() => setDiaVista(moverDia(fechaVista, -1))} aria-label="Día anterior" title="Día anterior"
              className="flex size-6 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800">‹</button>
            {/* En celular la fecha corta, para que quepa con las flechas */}
            <span className="hidden sm:inline">{new Date(fechaVista + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span className="sm:hidden">{new Date(fechaVista + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <button type="button" disabled={fechaVista >= diaBase} onClick={() => { const f = moverDia(fechaVista, 1); setDiaVista(f >= diaBase ? null : f) }} aria-label="Día siguiente" title="Día siguiente"
              className="flex size-6 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30">›</button>
            <input type="date" value={fechaVista} max={diaBase} aria-label="Ir a un día" title="Ir a un día"
              onChange={e => { const f = e.target.value; if (f) setDiaVista(f >= diaBase ? null : f) }}
              className="ml-1 h-6 rounded-md border border-gray-200 bg-white px-1 text-[0.6875rem] text-gray-700" />
            {fechaVista !== diaBase && (
              <button type="button" onClick={() => setDiaVista(null)} className="ml-2 font-medium text-green-800 hover:underline">
                {cerrado ? 'Ir al último día del lote' : 'Volver a hoy'}
              </button>
            )}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {/* CB-14 y CB-102: las metas propias del lote, a la vista. Antes se escondían
              mientras el lote estaba en levante (estado "preparacion"), que es justo
              cuando se registran las aves; ahora salen con cualquier lote. */}
          <Button onClick={() => setMetasOpen(true)} variant="outline">
            <Ic n="meta" /> Metas
          </Button>
          {/* Configurar e importar: en celular, en "Más" */}
          {manejarLotes && (
            <AccionesResponsive>
              <Button onClick={() => setConfigOpen(true)} variant="ghost">
                <Ic n="ajustes" /> Configurar galpón
              </Button>
              {onImportarExcel && <Button onClick={onImportarExcel} variant="ghost" title="Cargar días viejos desde el Excel de registro">
                <Ic n="diario" /> Importar Excel
              </Button>}
            </AccionesResponsive>
          )}
          {!enPostura && !cerrado && loteActual.proposito !== 'venta_levante' && (
            <Button
              onClick={abrirInicioPostura}
              disabled={!tieneLoQueCome}
              title={!tieneLoQueCome ? faltaParaRegistrar : undefined}
              variant="outline"
            >
              <Ic n="huevo" /> Marcar inicio de postura
            </Button>
          )}
          {!enPostura && !cerrado && (
            <Button
              onClick={registrarDiaSinNovedades}
              disabled={!listoParaRegistrar || guardandoSinNovedades}
              title={!listoParaRegistrar ? faltaParaRegistrar : undefined}
              variant="outline"
            >
              {guardandoSinNovedades ? 'Guardando...' : 'Día sin novedades'}
            </Button>
          )}
          {!cerrado && <Button
            className="order-first sm:order-none"
            onClick={() => hoy && !esHoy ? editarDiaVisto() : registrarDiaVisto()}
            disabled={!listoParaRegistrar}
            title={!listoParaRegistrar ? faltaParaRegistrar : undefined}
          >
            {hoy && !esHoy ? <><Ic n="editar" /> Editar el {fechaCorta}</> : <><Ic n="mas" /> {esHoy ? 'Registrar día' : `Registrar el ${fechaCorta}`}</>}
          </Button>}
        </div>
      </div>

      {/* Avisos: una franja cada uno, sin ocupar media pantalla */}
      {!listoParaRegistrar && !cerrado && (
        <BandejaAlertas alertas={[{ id: 'alimento', nivel: 'revisar', texto: consumoVencido && tieneLoQueCome ? <><strong>No se puede registrar el {fechaCorta}.</strong> {faltaParaRegistrar}</> : <><strong>Este galpón todavía no tiene alimento registrado.</strong> {faltaParaRegistrar}</>,
          accion: consumoVencido && tieneLoQueCome ? (cambiaConsumo ? { ...botonAlimento, texto: 'Definir consumo' } : undefined) : puede.ve('alimento') ? botonAlimento : undefined }]} />
      )}
      {!cerrado && <SugerenciasLote lote={loteActual} version={`${registros.length}-${registros[0]?.id ?? ''}-${huevosAcumulados}`} />}

      <Cuadricula>
        <DiaDelGalpon
          fecha={fechaVista} esHoy={esHoy} registro={hoy} eventos={eventosPorFecha.get(fechaVista) ?? []}
          consumoQueRegia={consumoQueRegia(fechaVista)} enPostura={enPostura}
          fechaNacimiento={loteActual.fecha_nacimiento} fechaEntrada={loteActual.fecha_inicio} avesActuales={loteActual.aves_actuales}
          onRegistrar={registrarDiaVisto} onEditar={editarDiaVisto} bloqueo={listoParaRegistrar ? null : faltaParaRegistrar}
          soloConsulta={cerrado}
        />
        {enPostura ? (<>
          <Widget className={ANCHO.cuarto} titulo={`Huevos ${delDia}`} icono="huevo" info="Huevos puestos frente a la meta del día: aves del día × % de meta de esa semana">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Anillo
                pct={hoy && metaHuevosDiaria ? (hoy.huevos_totales / metaHuevosDiaria) * 100 : posturaHoy ? Number(posturaHoy) : null}
                centro={hoy ? hoy.huevos_totales.toLocaleString('es-CO') : '—'}
                sub={metaHuevosDiaria ? `meta ${metaHuevosDiaria.toLocaleString('es-CO')} (${String(metaPostura).replace('.', ',')} %)` : 'huevos'}
                estado={hoy && metaHuevosDiaria ? (hoy.huevos_totales >= metaHuevosDiaria ? 'bien' : 'revisar') : 'normal'}
              />
              <div className="min-w-0 space-y-1.5 text-xs">
                {hoy ? (
                  <>
                    <TextoEstado estado={cumplimientoMeta ? (Number(cumplimientoMeta) >= 100 ? 'bien' : 'revisar') : 'normal'}>
                      {cumplimientoMeta ? `${cumplimientoMeta} % de la meta` : 'Sin meta diaria'}
                    </TextoEstado>
                    <p className="text-gray-400">Comerciales: {(hoy.huevos_totales - hoy.huevos_rotos - hoy.huevos_deformes - (hoy.huevos_podridos ?? 0)).toLocaleString('es-CO')}</p>
                  </>
                ) : <p className="text-gray-400">{esHoy ? 'Sin registro de hoy' : 'Sin registro ese día'}</p>}
                {!metaHuevosDiaria && <p>{definirMeta('Definir meta')}</p>}
              </div>
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo={`Postura ${delDia}`} icono="tendencia" info="Huevos del día ÷ aves del día. La rayita es la meta de esa semana (la propia, la de la guía o la de pico)">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Anillo
                pct={posturaHoy ? Number(posturaHoy) : null}
                centro={posturaHoy ? `${posturaHoy.replace('.', ',')} %` : '—'}
                sub={hayMetaPostura ? `${origenMeta} ${String(metaPostura).replace('.', ',')} %` : 'postura'}
                marca={hayMetaPostura ? metaPostura : null}
                estado={diffPuntosHoy == null ? 'normal' : diffPuntosHoy >= 0 ? 'bien' : diffPuntosHoy > -5 ? 'revisar' : 'mal'}
              />
              <div className="min-w-0 space-y-1.5 text-xs">
                {diffPuntosHoy != null ? (
                  <TextoEstado estado={diffPuntosHoy >= 0 ? 'bien' : diffPuntosHoy > -5 ? 'revisar' : 'mal'}>
                    {diffPuntosHoy >= 0 ? `+${n1(diffPuntosHoy)} pts sobre la meta` : `${n1(Math.abs(diffPuntosHoy))} pts bajo la meta`}
                  </TextoEstado>
                ) : <p className="text-gray-400">{hoy ? 'Sin meta de postura' : esHoy ? 'Sin registro de hoy' : 'Sin registro ese día'}</p>}
                {diffPuntosHoy != null && (
                  <p className="text-gray-400">
                    {diffPuntosHoy < 0
                      ? `${Math.round(perdidaHoy).toLocaleString('es-CO')} huevos bajo la meta`
                      : `${Math.round(excedenteHoy).toLocaleString('es-CO')} huevos sobre la meta`}
                  </p>
                )}
                {!hayMetaPostura && <p>{definirMeta('Definir meta')}</p>}
              </div>
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Ciclo de postura" icono="reloj">
            <Cifra etiqueta="Semana de postura" grande
              valor={semanaPostura != null ? (semanasCiclo ? `${semanaPostura} de ${semanasCiclo}` : String(semanaPostura)) : '—'} />
            <div className="mt-3">
              <BarraMeta
                etiqueta={inicioSemanaActual && finSemanaActual ? `${inicioSemanaActual.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} – ${finSemanaActual.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}` : 'Avance del ciclo'}
                valor={semanaPostura != null && semanasCiclo ? `${Math.round((semanaPostura / semanasCiclo) * 100)} %` : ''}
                pct={semanaPostura != null && semanasCiclo ? (semanaPostura / semanasCiclo) * 100 : null}
                nota={cerrado && loteActual.fecha_fin ? `Salió el ${new Date(loteActual.fecha_fin + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : fechaFinEstimada ? `Fin estimado: ${fechaFinEstimada.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Sin semanas de ciclo definidas'}
              />
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Mortalidad acumulada" icono="muerte" info="Viabilidad: el % de las aves que entraron que siguen vivas (cuenta las muertes del día y de los eventos clínicos)">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Anillo pct={viabilidad} centro={viabilidad != null ? `${n1(viabilidad)} %` : '—'} sub="viven" estado={Number(mortPct) < 3 ? 'bien' : Number(mortPct) < 6 ? 'revisar' : 'mal'} />
              <div className="min-w-0 space-y-1.5 text-xs">
                <Cifra etiqueta="Muertas" valor={mortAcum.toLocaleString('es-CO')} />
                <p className="text-gray-400">{mortPct.replace('.', ',')} % del lote inicial</p>
              </div>
            </div>
          </Widget>
        </>) : loteActual.proposito === 'venta_levante' ? (<>
          {/* Levante y venta: nada de postura (José, 23 nov 2026); el camino es hacia la venta */}
          <Widget className={ANCHO.cuarto} titulo="Levante" icono="calendario">
            <Cifra etiqueta="Semana de vida" valor={semanaVidaLevante != null ? String(semanaVidaLevante) : '—'} grande
              nota={`Semana ${semanasEnGalpon + 1} en el galpón`} />
            <div className="mt-3">
              <BarraMeta etiqueta="Camino a la venta" valor={semanasHastaVenta != null ? `${semanasEnGalpon + 1} de ${semanasHastaVenta}` : ''}
                pct={semanasHastaVenta ? ((semanasEnGalpon + 1) / semanasHastaVenta) * 100 : null}
                estado={diasParaVenta != null && diasParaVenta < 0 ? 'mal' : 'normal'}
                nota={loteActual.fecha_salida_programada ? `Venta: ${new Date(loteActual.fecha_salida_programada + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Sin fecha de venta: prográmala en Acciones del lote'} />
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Venta de las pollas" icono="recibo">
            {diasParaVenta == null ? (
              <Cifra etiqueta="Faltan" valor="—" grande nota="Programa la venta en Acciones del lote" />
            ) : diasParaVenta < 0 ? (
              <Cifra etiqueta="Venta" valor={<span className="text-red-700">Pasada {-diasParaVenta} día{diasParaVenta === -1 ? '' : 's'}</span>} grande nota="Registra la venta o cambia la fecha" />
            ) : (
              <Cifra etiqueta="Faltan" valor={diasParaVenta >= 14 ? `${Math.floor(diasParaVenta / 7)} semanas` : `${diasParaVenta} día${diasParaVenta === 1 ? '' : 's'}`} grande nota="para venderlas" />
            )}
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Galpón" icono="ubicacion">
            <div className="grid grid-cols-2 gap-3">
              <Cifra etiqueta="Densidad" valor={densidad ? `${densidad.replace('.', ',')}` : '—'} nota="aves / m²" grande />
              <Cifra etiqueta="Aves" valor={avesDelDia.toLocaleString('es-CO')} nota={`de ${loteActual.aves_iniciales.toLocaleString('es-CO')}`} grande />
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Mortalidad acumulada" icono="muerte" info="Viabilidad: el % de las aves que entraron que siguen vivas">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Anillo pct={viabilidad} centro={viabilidad != null ? `${n1(viabilidad)} %` : '—'} sub="viven" estado={Number(mortPct) < 3 ? 'bien' : Number(mortPct) < 6 ? 'revisar' : 'mal'} />
              <div className="min-w-0 space-y-1.5 text-xs">
                <Cifra etiqueta="Muertas" valor={mortAcum.toLocaleString('es-CO')} />
                <p className="text-gray-400">{mortPct.replace('.', ',')} % del lote inicial</p>
              </div>
            </div>
          </Widget>
        </>) : (<>
          <Widget className={ANCHO.cuarto} titulo="Semana de preparación" icono="calendario">
            <Cifra etiqueta="Semana en el galpón" valor={String(semanasEnGalpon + 1)} grande />
            <div className="mt-3">
              <BarraMeta etiqueta="Camino a la postura" valor={semanasHastaPostura ? `${semanasEnGalpon + 1} de ${semanasHastaPostura}` : ''}
                pct={semanasHastaPostura ? ((semanasEnGalpon + 1) / semanasHastaPostura) * 100 : null}
                estado={diasAtraso > 0 ? 'mal' : 'normal'}
                nota={loteActual.fecha_inicio_postura ? `Tentativa: ${new Date(loteActual.fecha_inicio_postura + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Sin fecha tentativa de postura'} />
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Inicio de postura" icono="reloj">
            {diasAtraso > 0 ? (
              <>
                <Cifra etiqueta="Postura" valor={<span className="text-red-700">Atrasada {textoAtraso}</span>} grande />
                <p className="mt-2 text-xs text-gray-500">Estaba prevista para el {new Date(loteActual.fecha_inicio_postura + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'long' })}. Márcala cuando empiece o cambia la fecha en {definirMeta('Configurar galpón')}</p>
              </>
            ) : (
              <>
                <Cifra etiqueta="Faltan" valor={semanasFaltantesPostura != null ? `${semanasFaltantesPostura} semana${semanasFaltantesPostura === 1 ? '' : 's'}` : '—'} grande />
                <p className="mt-2 text-xs text-gray-400">{fechaFinEstimada ? `Fin del ciclo est.: ${fechaFinEstimada.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'para iniciar la postura'}</p>
              </>
            )}
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Galpón" icono="ubicacion">
            <div className="grid grid-cols-2 gap-3">
              <Cifra etiqueta="Densidad" valor={densidad ? `${densidad.replace('.', ',')}` : '—'} nota="aves / m²" grande />
              <Cifra etiqueta="Aves" valor={avesDelDia.toLocaleString('es-CO')} nota={`de ${loteActual.aves_iniciales.toLocaleString('es-CO')}`} grande />
            </div>
          </Widget>

          <Widget className={ANCHO.cuarto} titulo="Mortalidad acumulada" icono="muerte" info="Viabilidad: el % de las aves que entraron que siguen vivas">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Anillo pct={viabilidad} centro={viabilidad != null ? `${n1(viabilidad)} %` : '—'} sub="viven" estado={Number(mortPct) < 3 ? 'bien' : Number(mortPct) < 6 ? 'revisar' : 'mal'} />
              <div className="min-w-0 space-y-1.5 text-xs">
                <Cifra etiqueta="Muertas" valor={mortAcum.toLocaleString('es-CO')} />
                <p className="text-gray-400">{mortPct.replace('.', ',')} % del lote inicial</p>
              </div>
            </div>
          </Widget>
        </>)}

        {/* Las curvas de postura y gramaje del galpón */}
        {enPostura && (
          <PlegableMovil className={`${ANCHO.todo} [&>*]:h-full`} titulo="Curvas de postura y gramaje" icono="grafica" resumen="Postura y peso del huevo frente a la meta">
            <GraficasPostura
              loteId={loteActual.id}
              fechaInicioPostura={loteActual.fecha_inicio_postura}
              fechaInicio={loteActual.fecha_inicio}
              metaPosturaPct={loteActual.meta_postura_pct}
              metaDeDia={f => metaDeFecha(loteActual, f, guia, base)?.pct ?? null}
              version={`${registros.length}-${registros[0]?.id ?? ''}-${huevosAcumulados}`}
              hasta={esHoy ? undefined : fechaVista}
            />
          </PlegableMovil>
        )}

        {enPostura && puede.verDinero && (
          <Widget plegable className={ANCHO.tercio} titulo={`Dinero ${delDia}`} icono="dinero" info="Según el precio por tamaño configurado en Ventas de la finca">
            <div className="space-y-4">
              <Cifra etiqueta={`Ingreso por venta ${delDia}`} valor={ingresoHoy > 0 ? cop(ingresoHoy) : '—'} grande
                nota={precioPromedio > 0 ? undefined : 'Pon el precio del huevo en Ventas de la finca'} />
              {hayMetaPostura ? (
                <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                  <Cifra etiqueta={`Pérdida ${delDia}`} valor={<span className={perdidaHoy > 0 ? 'text-red-600' : undefined}>{precioPromedio > 0 ? cop(valorPerdidoHoy) : Math.round(perdidaHoy).toLocaleString('es-CO')}</span>}
                    nota={`${Math.round(perdidaHoy).toLocaleString('es-CO')} huevos`} />
                  <Cifra etiqueta="Pérdida 30 días" valor={<span className={huevosPerdidos30 > 0 ? 'text-red-600' : undefined}>{precioPromedio > 0 ? cop(valorPerdido30) : Math.round(huevosPerdidos30).toLocaleString('es-CO')}</span>}
                    nota={`${Math.round(huevosPerdidos30).toLocaleString('es-CO')} huevos`} />
                </div>
              ) : (
                <p className="border-t border-gray-100 pt-3 text-xs text-gray-500">Pérdida por baja postura: {definirMeta('define la meta de % postura')}</p>
              )}
            </div>
          </Widget>
        )}

        <Widget plegable className={ANCHO.tercio} titulo="Alimento" icono="alimento"
          accion={onIrAlimento ? <AccionWidget onClick={onIrAlimento}>Ver alimento</AccionWidget> : <AccionWidget href={`/alimento?lote=${loteActual.id}`}>Ver alimento</AccionWidget>}>
          <p className="truncate text-sm font-semibold text-gray-900">{esHoy && !cerrado ? (tipoAlimentoActivo?.nombre ?? 'Sin alimento registrado') : `Consumo del ${fechaCorta}`}</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Cifra etiqueta="Kg al día" valor={kgTotalHoy != null ? n1(kgTotalHoy) : '—'} />
            <Cifra etiqueta={`Bultos (${pesoBulto} kg)`} valor={bultosHoy > 0 ? bultosHoy.toLocaleString('es-CO', { maximumFractionDigits: 2 }) : '—'} />
            <Cifra etiqueta="g por gallina" valor={gramosGallinaHoy != null ? Math.round(gramosGallinaHoy).toLocaleString('es-CO') : '—'} />
          </div>
          <div className="mt-4">
            <p className="mb-1.5 text-[0.6875rem] text-gray-400">Kg por día, últimos {ultimos14.length || 14} días</p>
            <MiniBarras valores={ultimos14.map(r => consumoEfectivoPorFecha.get(r.fecha) ?? null)} etiquetas={ultimos14.map(r => etiquetaDia(r.fecha))} formato={v => `${n1(v)} kg`} />
          </div>
        </Widget>

        {enPostura ? (
          <Widget plegable className={ANCHO.tercio} titulo="Galpón" icono="ubicacion">
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <Cifra etiqueta="HAA" valor={haa ? haa.replace('.', ',') : '—'} nota="huevos por ave alojada" grande />
              <Cifra etiqueta="Densidad" valor={densidad ? densidad.replace('.', ',') : '—'} nota="aves / m²" grande />
              <Cifra etiqueta={`Meta ${delDia}`} valor={hayMetaPostura ? `${String(metaPostura).replace('.', ',')} %` : '—'}
                nota={metaHuevosDiaria ? `${metaHuevosDiaria.toLocaleString('es-CO')} huevos · ${origenMeta}` : definirMeta('Definir')} />
              <Cifra etiqueta={fechaVista === diaBase ? 'Huevos del lote' : `Huevos hasta el ${fechaCorta}`} valor={huevosHasta.toLocaleString('es-CO')} nota={`${avesAlojadasPostura.toLocaleString('es-CO')} aves al empezar la postura`} />
            </div>
          </Widget>
        ) : (
          <Widget className={ANCHO.tercio} titulo="Próximo paso" icono={loteActual.proposito === 'venta_levante' ? 'recibo' : 'huevo'}>
            {loteActual.proposito === 'venta_levante' ? (
              // Levante y venta: nada de postura (José); lo que sigue es la venta de las pollas
              <p className="text-sm text-gray-600">
                Son pollas para vender{loteActual.fecha_salida_programada ? `, hacia el ${new Date(loteActual.fecha_salida_programada + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}` : ''}.
                Antes de la venta llega un recordatorio con la lista de chequeo. Si deciden dejarlas para postura, cambia para qué están.
              </p>
            ) : (
              <>
                <p className="text-sm text-gray-600">Cuando el lote empiece a poner, márcalo para llevar huevos, postura y metas.</p>
                <Button className="mt-4" onClick={abrirInicioPostura} disabled={!tieneLoQueCome} title={!tieneLoQueCome ? faltaParaRegistrar : undefined}>
                  <Ic n="huevo" /> Marcar inicio de postura
                </Button>
              </>
            )}
          </Widget>
        )}

        <Widget plegable className={ANCHO.tercio} titulo="Registros del mes" icono="calendario" info={enPostura ? 'Cada día pintado según los huevos de ese día; el punto rojo marca un evento clínico. Toca un día para verlo arriba' : 'Días con registro; el punto rojo marca un evento clínico'}>
          <CalendarioMes valores={valoresCalendario} marcados={diasConEvento} desde={loteActual.fecha_nacimiento ?? loteActual.fecha_inicio}
            seleccionado={fechaVista} onElegir={f => setDiaVista(f === hoyStr ? null : f)}
            formato={v => enPostura ? `${v.toLocaleString('es-CO')} huevos` : `${n1(v)} kg de alimento`} />
        </Widget>

        {enPostura && (
          <PlegableMovil className={`${ANCHO.dosTercios} [&>*]:h-full`} titulo="Calidad del huevo" icono="huevo" resumen="Rotos, sucios y tamaños">
            <RevisionCalidadHuevo
              loteId={loteActual.id}
              fincaId={loteActual.finca_id}
              fechaInicioPostura={loteActual.fecha_inicio_postura}
              fechaInicioLote={loteActual.fecha_inicio}
              registros={registros}
              hasta={esHoy ? undefined : fechaVista}
            />
          </PlegableMovil>
        )}

        {enPostura && (
          <PlegableMovil className={`${ANCHO.dosTercios} [&>*]:h-full`} titulo="Predicción de la postura" icono="idea" resumen="Lo que se espera las próximas semanas">
            <PrediccionPostura key={fechaVista} lote={loteActual} version={`${registros.length}-${registros[0]?.id ?? ''}-${huevosAcumulados}`} hasta={esHoy ? undefined : fechaVista} />
          </PlegableMovil>
        )}
        {enPostura && !cerrado && (
          <PlegableMovil className={`${ANCHO.tercio} [&>*]:h-full`} titulo="Horarios de recolección" icono="reloj" resumen="Cuándo se recogen los huevos">
            <HorariosRecoleccion loteId={loteActual.id} fincaId={loteActual.finca_id} />
          </PlegableMovil>
        )}

        <Widget plegable className={ANCHO.todo} titulo="Historial (alimento y muertes)" icono="diario"
          info="Cada día es una fila con sus muertes y su causa. El evento clínico de ese día va en su propia columna, al lado, con sus afectadas y sus muertas."
          accion={totalDias > 14 ? <AccionWidget onClick={() => setVerTodoHistorial(v => !v)}>{verTodoHistorial ? 'Ver solo 14 días' : `Ver los ${totalDias} días`}</AccionWidget> : undefined}>
          {loading ? (
            <div className="p-4 space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
            </div>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    {enPostura && <TableHead className="text-right">Huevos</TableHead>}
                    <TableHead className="text-right">Alimento kg</TableHead>
                    <TableHead className="text-right">Muertes</TableHead>
                    <TableHead>Causa</TableHead>
                    <TableHead>Evento clínico</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* El galpón recién creado ya muestra su fecha de entrada: no hay que
                      esperar al primer día registrado para ver la tabla. */}
                  {fechasHistorial.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={enPostura ? 7 : 6} className="py-8 text-center">
                        <p className="text-3xl mb-1"><Ic n="diario" /></p>
                        <p className="text-gray-600 font-medium text-sm">Sin días registrados todavía</p>
                        <p className="text-xs text-gray-400 mb-3">
                          {loteActual.estado === 'preparacion' ? 'Registra alimento, muertes o eventos clínicos del día' : 'Registra el primer día'}
                        </p>
                        <Button size="sm" onClick={() => setModalOpen(true)} className="bg-green-700 hover:bg-green-800 text-white">
                          + Registrar día
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}
                  {filasVisibles.map(fila => {
                    if (fila.tipo === 'separador') {
                      return (
                        <TableRow key={fila.key} className="border-y border-green-100 bg-green-50/60 hover:bg-green-50/60">
                          <TableCell colSpan={enPostura ? 7 : 6} className="py-2">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-green-900">
                              <span className="font-semibold"><Ic n="calendario" /> {fila.etiquetaSemana}</span>
                              <span>
                                {fila.inicio.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} – {fila.fin.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
                              </span>
                              <span>Alimento: {fijo(fila.totalAlimento, 1)} kg</span>
                              <span>Mortalidad: {fila.mortalidad}</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    }
                    if (fila.tipo === 'hito') {
                      const cls = fila.color === 'verde'
                        ? 'border-y border-green-200 bg-green-100/60 text-green-900 hover:bg-green-100/60'
                        : 'border-y border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-50'
                      return (
                        <TableRow key={fila.key} className={cls}>
                          <TableCell colSpan={enPostura ? 7 : 6} className="py-2">
                            <div className="flex items-center gap-3 text-xs font-medium">
                              <span>{fila.etiqueta}</span>
                              <span className="font-normal opacity-80">
                                {new Date(fila.fecha + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    }
                    const r = fila.registro
                    return (
                      <TableRow key={fila.key}>
                        <TableCell className="font-medium text-sm">{formatDate(r.fecha)}</TableCell>
                        {enPostura && (
                          <TableCell className="text-right font-medium">
                            {r.huevos_totales > 0 ? r.huevos_totales.toLocaleString('es-CO') : '—'}
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          {(consumoEfectivoPorFecha.get(r.fecha) ?? 0) > 0
                            ? fijo(consumoEfectivoPorFecha.get(r.fecha) ?? 0, 1)
                            : '—'}
                          {/* El cambio de consumo va en un punto con su detalle al pasar o tocar,
                              para no desordenar la tabla (José, 23 nov 2026) */}
                          {cambiosConsumo.has(r.fecha) && (
                            <DetallePunto texto={cambiosConsumo.get(r.fecha) == null
                              ? 'Consumo inicial del galpón'
                              : `El consumo cambió: antes eran ${Number(cambiosConsumo.get(r.fecha)).toFixed(1)} kg`} />
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {r.muertes > 0 ? <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-red-50 px-2 text-xs font-semibold text-red-600">{r.muertes}</span> : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">
                          {r.causa_muerte ? CAUSAS_LABEL[r.causa_muerte] ?? r.causa_muerte : '—'}
                        </TableCell>
                        {/* El evento clínico va al lado de la causa, en su propia columna */}
                        <TableCell className="text-xs">
                          {fila.eventos.length === 0 ? (
                            <span className="text-gray-400">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {fila.eventos.map(ev => (
                                <span
                                  key={ev.id}
                                  className="inline-flex max-w-full flex-col rounded-md border border-red-200 bg-red-50 px-2 py-1 leading-tight text-red-700"
                                >
                                  <span className="truncate text-[11px] font-semibold">
                                    <Ic n="clinico" /> {ev.causa ? CAUSAS_LABEL[ev.causa] ?? ev.causa : ev.descripcion}
                                  </span>
                                  <span className="truncate text-[10px] text-red-500">
                                    {TIPO_EVENTO_LABEL[ev.tipo_evento] ?? ev.tipo_evento}
                                    {(ev.aves_afectadas ?? 0) > 0 ? ` · ${ev.aves_afectadas} afectadas` : ''}
                                    {(ev.aves_muertas ?? 0) > 0 ? ` · ${ev.aves_muertas} muertas` : ''}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-500" onClick={() => { setRegistroEditar(r); setModalOpen(true) }}><Ic n="editar" /></Button>
                            <Button
                              size="sm" variant="ghost"
                              className={confirmandoEliminar === r.id ? 'h-7 px-2 text-xs text-white bg-red-600 hover:bg-red-700' : 'h-7 px-2 text-xs text-red-600'}
                              onClick={() => eliminarRegistro(r)}
                            >
                              {confirmandoEliminar === r.id ? '¿Confirmar?' : <Ic n="borrar" />}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Widget>
      </Cuadricula>

      <ConfigurarRecoleccionModal
        open={modalRecoleccionObligatoria}
        loteId={loteActual.id}
        fincaId={loteActual.finca_id}
        onListo={() => {
          setModalRecoleccionObligatoria(false)
          // Encadena con el registro del primer día de postura
          setRegistroEditar(null)
          setModalOpen(true)
        }}
      />


      <RegistrarProduccionModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setRegistroEditar(null); setFechaNueva(null) }}
        loteId={loteActual.id}
        fincaId={loteActual.finca_id}
        avesActuales={loteActual.aves_actuales}
        fechaInicio={loteActual.fecha_inicio}
        estadoLote={loteActual.estado}
        soloLevante={loteActual.proposito === 'venta_levante'}
        registroExistente={registroEditar}
        fechaSugerida={fechaNueva}
        onCreated={() => { fetchRegistros(); fetchEventosClinicos(); onLoteUpdated() }}
      />

      <IniciarPosturaModal
        open={iniciarPosturaOpen}
        onClose={() => setIniciarPosturaOpen(false)}
        nombreGalpon={loteActual.nombre}
        avesActuales={loteActual.aves_actuales}
        inicial={(() => {
          // Lo que se trazó al registrar el lote (metas_lote) arranca la configuración de la postura
          const m = (loteActual.metas_lote ?? {}) as MetasLote
          return {
            semanas_ciclo_postura: loteActual.semanas_ciclo_postura ?? m.semanasCiclo ?? undefined,
            meta_postura_pct: loteActual.meta_postura_pct ?? m.pico ?? undefined,
            meta_huevos_diaria: loteActual.meta_huevos_diaria,
            fecha_salida_programada: loteActual.fecha_salida_programada,
            pct_inicio_postura: loteActual.pct_inicio_postura,
            semana_pico_esperada: loteActual.semana_pico_esperada,
            peso_huevo_esperado_g: loteActual.peso_huevo_esperado_g ?? m.pesoHuevo ?? null,
            peso_aves_inicio_postura_g: loteActual.peso_aves_inicio_postura_g,
          }
        })()}
        onConfirmar={marcarInicioPostura}
      />

      {metasOpen && <MetasLoteModal
        open
        onClose={() => setMetasOpen(false)}
        lote={loteActual}
        soloLectura={cerrado || !manejarLotes}
        onUpdated={updated => onLoteUpdated(updated)}
      />}

      <ConfigurarGalponModal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        lote={loteActual}
        onUpdated={updated => onLoteUpdated(updated)}
        onDeleted={onLoteDeleted}
      />
    </div>
  )
}

/** Un punto pequeño que muestra su detalle al pasar el mouse o al tocarlo */
function DetallePunto({ texto }: { texto: string }) {
  return (
    <span tabIndex={0} aria-label={texto} className="group relative ml-1.5 inline-flex size-4 cursor-help items-center justify-center rounded-full align-middle outline-none">
      <span className="size-2 rounded-full bg-amber-500" />
      <span role="tooltip" className="pointer-events-none absolute left-0 bottom-full z-20 mb-1 hidden w-max max-w-48 rounded-md bg-gray-900 px-2 py-1 text-left text-[0.6875rem] font-normal text-white shadow group-hover:block group-focus:block">
        {texto}
      </span>
    </span>
  )
}
