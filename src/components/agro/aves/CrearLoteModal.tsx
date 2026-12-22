'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { avisarCambioRegistro } from '@/lib/registroFinca'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import CampoConMemoria, { nombreRecordado, useOrigenesAves } from '@/components/agro/CampoConMemoria'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CurrencyInput } from '@/components/ui/currency-input'
import type { Database } from '@/types/database'
import { hoyLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { LINEAS_PONEDORAS as LINEAS, edadASemanas, edadAlLlegar, fechaDeSemanaDeVida, nacimientoDesdeEdad, semanaDeVida, semanaInicioPostura, lineasDeLaFinca, type UnidadEdad } from '@/lib/referencias'
import EdadAlLlegarInput from './EdadAlLlegarInput'
import LoNormalDeLaLinea from './referencias/LoNormalDeLaLinea'
import { useReferencia } from '@/lib/useReferencia'
import { avisoDeAves } from '@/lib/comparacionPrecios'
import { useFinca } from '@/components/agro/FincaProvider'
import { leerConfigAves } from '@/lib/configAves'
import { resumenDeGuia } from '@/lib/lineas'
import { gramosGuiaEnSemana } from '@/lib/consumoGuia'
import MensajeGuia from '@/components/agro/alimento/aves/MensajeGuia'
import SugerenciaAlimento from '@/components/agro/alimento/aves/SugerenciaAlimento'
import CrearTipoAlimentoModal from '@/components/agro/alimento/aves/CrearTipoAlimentoModal'
import { agregarVacunaFinca, normalizarVacuna, useVacunasFinca } from '@/lib/vacunas'
import { BotonMasVacuna, FormAgregarVacuna } from './sanitario/AgregarVacuna'
import { PROPOSITOS, type Proposito } from '@/lib/lotesAves'
import {
  LLEGADAS, EDAD_TIPICA, DESCRIPCION_PROPOSITO, metasParaGuardarLote, metasSugeridas, recordatoriosDelLote, type Llegada,
} from '@/lib/registroAves'
import ProgramaDelGalpon from '@/components/agro/alimento/aves/ProgramaDelGalpon'
import { Info } from '@/components/ui/info'
import { usePermisos, useVerDinero } from '@/components/agro/RolProvider'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type Instalacion = Database['public']['Tables']['instalaciones']['Row']
type Plantilla = Database['public']['Tables']['plantillas_lote_aves']['Row']
type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']

interface Props {
  open: boolean
  onClose: () => void
  fincaId: string
  /** Galpones de la finca: las aves entran a uno que esté vacío */
  galpones: Instalacion[]
  /** Galpones que ya tienen aves, por id */
  ocupados: Set<string>
  /** Galpones vacíos todavía en vacío sanitario, con la fecha en que terminan */
  vacioSanitario?: Record<string, string>
  /** Galpón con el que abre, si se llegó desde uno vacío */
  galponInicialId?: string | null
  onCreated: (lote: LoteAves) => void
}

const SIN_PLANTILLA = 'ninguna'
const OTRA = 'Otra'
const PASOS = ['Aves', 'Datos de origen', 'Alimento', 'Costos y fechas'] as const

/** Un número escrito con coma o con punto. null = vacío; NaN = no es un número */
const leerNumero = (v: string) => (v.trim() === '' ? null : /^\d+([.,]\d+)?$/.test(v.trim()) ? Number(v.trim().replace(',', '.')) : NaN)
/** El peso al llegar va en gramos: «1.350» son mil trescientos cincuenta, no uno y pico */
const leerPeso = (v: string) => (/^\d{1,3}\.\d{3}$/.test(v.trim()) ? Number(v.trim().replace('.', '')) : leerNumero(v))
// Semana de vida en que suelen empezar a poner, si no hay guía de la línea
const SEMANA_POSTURA_DEFECTO = 19

function fechaLarga(f: string) {
  return new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function defaultForm(galponId: string) {
  return {
    instalacion_id: galponId,
    llegada: 'pollitas_dia' as Llegada,
    proposito: 'ciclo_completo' as Proposito,
    linea_genetica: '',
    linea_otra: '',
    referencia_id: '',
    fecha_inicio: hoyLocal(),
    // Edad: en días o semanas, o la fecha de nacimiento (la app calcula la otra)
    edad: EDAD_TIPICA.pollitas_dia.valor,
    edad_unidad: EDAD_TIPICA.pollitas_dia.unidad as UnidadEdad,
    fecha_nacimiento: '',
    aves_iniciales: '',
    aves_facturadas: '',
    aves_muertas_llegada: '',
    costo_total: '',
    // Primer consumo (José, 23 nov 2026): las aves comen desde el día que entran
    alimento_id: '',
    consumo: '',
    consumo_modo: 'g_ave' as 'g_ave' | 'kg',
    consumo_hasta: '',
    // Fechas según el propósito, en semanas de vida (la fecha sale sola, o se escribe)
    semana_postura: '',
    semana_salida: '',
    fecha_salida: '',
    metas: {} as Record<string, string>,
    // Datos de origen
    origen_aves: '',
    peso_llegada_g: '',
    uniformidad_llegada_pct: '',
    vacunas_llegada: '',
    factura_remision: '',
    machos_pct: '',
    observaciones: '',
    // Vacío sanitario del galpón (registro; no bloquea)
    registrar_vacio: false,
    vacio: { fecha_inicio: '', fecha_fin: '', producto: '', dosis: '', aplicaciones: '', control_roedores: false, control_insectos: false, cambio_cama: false, responsable: '' },
    plantilla_id: SIN_PLANTILLA,
    guardar_plantilla: false,
    nombre_plantilla: '',
  }
}
type Form = ReturnType<typeof defaultForm>

/**
 * Registrar las aves que entran a un galpón, como lo pidió José (19 nov 2026):
 * primero cómo llegan y para qué entran, y de ahí solo lo que aplica. Bastan
 * siete datos (cómo llegan, para qué, galpón, línea, fecha de entrada, edad y
 * aves); lo demás se puede completar después. La postura no se configura aquí:
 * se configura al marcar su inicio. El lote deja programados sus recordatorios.
 */
export default function CrearLoteModal({ open, onClose, fincaId, galpones, ocupados, vacioSanitario = {}, galponInicialId, onCreated }: Props) {
  const verDinero = useVerDinero()
  const supabase = createClient()
  const { fincaActual } = useFinca()
  // Solo las líneas que la finca marcó (si no ha marcado, todas)
  const lineasFinca = lineasDeLaFinca(fincaActual?.lineas_geneticas, [])
  const cfg = leerConfigAves(fincaActual?.config_aves)
  const [loading, setLoading] = useState(false)
  const origenes = useOrigenesAves(fincaId, open)
  const libres = galpones.filter(g => !ocupados.has(g.id))
  const galponPorDefecto = () => galponInicialId ?? (libres.find(g => !vacioSanitario[g.id]) ?? libres[0])?.id ?? ''
  const [form, setForm] = useState<Form>(() => defaultForm(galponPorDefecto()))
  const [salidaManual, setSalidaManual] = useState(false)
  const [paso, setPaso] = useState(1)
  const [plantillas, setPlantillas] = useState<Plantilla[]>([])
  const [alimentos, setAlimentos] = useState<TipoAlimento[]>([])

  useEffect(() => {
    if (!open) return
    setForm(defaultForm(galponPorDefecto()))
    setSalidaManual(false)
    setPaso(1)
    let vigente = true
    supabase.from('plantillas_lote_aves').select('*').eq('finca_id', fincaId).order('nombre')
      .then(({ data }) => { if (vigente) setPlantillas(data ?? []) })
    supabase.from('tipos_alimento_aves').select('*').eq('finca_id', fincaId).eq('activo', true).order('nombre')
      .then(({ data }) => { if (vigente) setAlimentos(data ?? []) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, galponInicialId, fincaId])

  const referencia = useReferencia(form.referencia_id)
  const { vacunas: vacunasFinca, guardada: listaGuardada } = useVacunasFinca(fincaId)
  // CB-85: quien define el esquema agrega aquí mismo una vacuna que no está en la lista
  const { manejarLotes: puedeAgregarVacuna } = usePermisos()
  // CB-153: quien maneja los lotes (Zootecnista incluido) registra el alimento que falta sin salir de aquí
  const [modalAlimento, setModalAlimento] = useState(false)
  const recargarAlimentos = () => {
    supabase.from('tipos_alimento_aves').select('*').eq('finca_id', fincaId).eq('activo', true).order('nombre')
      .then(({ data }) => setAlimentos(data ?? []))
  }
  const [agregandoVacuna, setAgregandoVacuna] = useState(false)
  async function agregarVacunaTraida(nombre: string, semana: number | null): Promise<string | null> {
    const error = await agregarVacunaFinca(fincaId, { vacunas: vacunasFinca, guardada: listaGuardada }, nombre, semana, false)
    if (error) return error
    setForm(p => ({ ...p, vacunas_llegada: [...p.vacunas_llegada.split(',').map(x => x.trim()).filter(Boolean), nombre.trim()].join(', ') }))
    setAgregandoVacuna(false)
    toast.success(`${nombre.trim()} quedó en la lista de vacunas de la finca`)
    return null
  }
  const guia = referencia ? resumenDeGuia(referencia) : null
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(p => ({ ...p, [k]: v }))
  const setVacio = (k: keyof Form['vacio'], v: string | boolean) => setForm(p => ({ ...p, vacio: { ...p.vacio, [k]: v } }))

  // ── Edad: de la edad sale el nacimiento, o del nacimiento la edad ──
  const edadValida = form.edad.trim() !== '' && Number(form.edad) >= 0
  const fechaNacimiento = form.fecha_nacimiento
    || (edadValida ? nacimientoDesdeEdad(form.fecha_inicio, edadASemanas(Number(form.edad), form.edad_unidad)) : null)
  const enPostura = form.llegada === 'en_postura'

  // ── Fechas según el propósito (José, punto 4): cada uno ve solo las suyas ──
  const semanaPosturaGuia = semanaInicioPostura(referencia) ?? SEMANA_POSTURA_DEFECTO
  const pidePostura = !enPostura && form.proposito !== 'venta_levante'
  const semanaPostura = form.semana_postura.trim() !== '' ? Number(form.semana_postura) : semanaPosturaGuia
  const fechaPostura = pidePostura && fechaNacimiento
    ? (() => { const f = fechaDeSemanaDeVida(fechaNacimiento, semanaPostura); return f < form.fecha_inicio ? form.fecha_inicio : f })()
    : null
  const semanaSalidaDefecto = form.proposito === 'venta_levante' ? cfg.semanaVentaPollas : form.proposito === 'ciclo_completo' ? cfg.semanaFinProduccion : null
  const semanaSalida = form.semana_salida.trim() !== '' ? Number(form.semana_salida) : semanaSalidaDefecto
  const salidaCalculada = fechaNacimiento && semanaSalida ? fechaDeSemanaDeVida(fechaNacimiento, semanaSalida) : ''
  const fechaSalida = salidaManual ? form.fecha_salida : salidaCalculada
  // CB-18: la Semana de venta de las metas se llena sola con la semana de salida
  const semanaFinCiclo = fechaNacimiento && fechaSalida ? semanaDeVida(fechaNacimiento, fechaSalida) : semanaSalida
  const ventaManual = form.metas.semanaVenta !== undefined
  // Semanas de producción entre el inicio de postura y la salida
  const inicioProduccion = enPostura ? form.fecha_inicio : fechaPostura
  const semanasProduccion = inicioProduccion && fechaSalida && form.proposito !== 'venta_levante'
    ? Math.round((new Date(fechaSalida + 'T00:00:00').getTime() - new Date(inicioProduccion + 'T00:00:00').getTime()) / (7 * 86400000))
    : null

  function elegirLlegada(l: Llegada) {
    setForm(p => ({
      ...p, llegada: l,
      edad: p.fecha_nacimiento ? p.edad : EDAD_TIPICA[l].valor,
      edad_unidad: p.fecha_nacimiento ? p.edad_unidad : EDAD_TIPICA[l].unidad,
      // Unas aves que ya ponen no se venden como pollas
      proposito: l === 'en_postura' && p.proposito === 'venta_levante' ? 'ciclo_completo' : p.proposito,
    }))
  }

  function elegirProposito(p: Proposito) {
    setSalidaManual(false)
    setForm(prev => ({ ...prev, proposito: p, semana_salida: '' }))
  }

  function cambiarNacimiento(f: string) {
    if (!f) { set('fecha_nacimiento', ''); return }
    const e = edadAlLlegar(f, form.fecha_inicio)
    setForm(p => ({ ...p, fecha_nacimiento: f, edad: e.valor, edad_unidad: e.unidad }))
  }

  function aplicarPlantilla(id: string) {
    const p = plantillas.find(x => x.id === id)
    if (!p) { set('plantilla_id', SIN_PLANTILLA); return }
    setSalidaManual(false)
    const edad = (() => {
      if (p.edad_llegada_semanas == null) return null
      const dias = Math.round(Number(p.edad_llegada_semanas) * 7)
      return dias % 7 === 0 ? { edad: String(dias / 7), edad_unidad: 'semanas' as UnidadEdad } : { edad: String(dias), edad_unidad: 'dias' as UnidadEdad }
    })()
    setForm(prev => ({
      ...prev,
      plantilla_id: id,
      linea_genetica: p.linea_genetica && LINEAS.includes(p.linea_genetica) ? p.linea_genetica : p.linea_genetica ? OTRA : '',
      linea_otra: p.linea_genetica && !LINEAS.includes(p.linea_genetica) ? p.linea_genetica : '',
      referencia_id: p.referencia_id ?? '',
      proposito: p.proposito,
      llegada: p.estado_llegada === 'activo' ? 'en_postura' : (p.edad_llegada_semanas ?? 0) >= 14 ? 'levantadas' : 'pollitas_dia',
      fecha_nacimiento: '',
      ...(edad ?? {}),
      semana_salida: p.semana_salida != null ? String(p.semana_salida) : '',
      metas: {
        ...prev.metas,
        ...(p.meta_postura_pct != null ? { pico: String(Number(p.meta_postura_pct)) } : {}),
        ...(p.semanas_ciclo_postura != null ? { semanasCiclo: String(p.semanas_ciclo_postura) } : {}),
      },
    }))
  }

  async function borrarPlantilla() {
    const p = plantillas.find(x => x.id === form.plantilla_id)
    if (!p || !window.confirm(`¿Borrar la configuración "${p.nombre}"? Los lotes que la usaron no cambian.`)) return
    const { error } = await supabase.from('plantillas_lote_aves').delete().eq('id', p.id)
    if (error) { toast.error('No se pudo borrar la configuración'); return }
    setPlantillas(prev => prev.filter(x => x.id !== p.id))
    set('plantilla_id', SIN_PLANTILLA)
    toast.success('Configuración borrada')
  }

  const galpon = galpones.find(g => g.id === form.instalacion_id) ?? null
  const vacioHasta = galpon ? vacioSanitario[galpon.id] : undefined
  const area = galpon?.area_m2 != null ? Number(galpon.area_m2) : null
  // CB-15 (José): las aves del lote son las vivas al ingreso = contadas − muertas en
  // el transporte. Con ellas va la densidad y con ellas arranca la postura.
  const contadas = Number(form.aves_iniciales) || 0
  const muertasLlegada = Number(form.aves_muertas_llegada) || 0
  const aves = Math.max(0, contadas - muertasLlegada)
  const densidad = area && area > 0 && aves ? aves / area : null
  const costo = Number(form.costo_total) || 0
  const linea = form.linea_genetica === OTRA ? form.linea_otra.trim() : form.linea_genetica
  const facturadas = Number(form.aves_facturadas) || 0
  // Lo que la guía dice que come un ave a la edad con que llega, para todo el galpón
  // CB-101: la misma regla de toda la app (16 semanas = semana 16; 113 días = semana 17)
  const semanaLlegada = fechaNacimiento ? semanaDeVida(fechaNacimiento, form.fecha_inicio) : null
  const gramosGuia = gramosGuiaEnSemana(referencia, semanaLlegada)
  const consumoGuia = gramosGuia == null ? null : form.consumo_modo === 'g_ave' ? Math.round(gramosGuia * 10) / 10
    : aves > 0 ? Math.round((gramosGuia * aves) / 100) / 10 : null
  // El consumo en kg del galpón: directo, o g por ave × aves ÷ 1.000
  const consumoKg = form.consumo.trim() === '' ? null
    : form.consumo_modo === 'kg' ? Number(form.consumo) : Math.round(Number(form.consumo) * aves / 10) / 100
  // CB-73: los g por ave del consumo, para compararlos con la guía (kg × 1.000 ÷ aves)
  const gAveConsumo = form.consumo.trim() === '' ? null
    : form.consumo_modo === 'g_ave' ? Number(form.consumo) || null
    : aves > 0 && Number(form.consumo) > 0 ? Math.round(Number(form.consumo) * 1000 / aves * 10) / 10 : null
  // CB-78: las metas ya no se piden aquí. El lote queda con las que propone la guía
  // (y la semana de venta y las aves a vender) y se ajustan en Producción → Metas (CB-77)
  const sugerida = metasSugeridas({ guia, proposito: form.proposito, semanaFinProduccion: cfg.semanaFinProduccion,
    semanasProduccion, semanaSalida: semanaFinCiclo ?? semanaSalida, aves })

  const nombrePlantilla = form.nombre_plantilla.trim()

  // CB-165: los datos de origen importantes. Si faltan se avisa, pero no bloquean
  const pesoLlegada = leerPeso(form.peso_llegada_g)
  const uniformidadLlegada = leerNumero(form.uniformidad_llegada_pct)
  const machosLlegada = leerNumero(form.machos_pct)
  const faltaOrigen = [
    pesoLlegada == null && 'el peso promedio al llegar',
    uniformidadLlegada == null && 'la uniformidad al llegar',
    !form.vacunas_llegada.trim() && 'las vacunas que traen',
    machosLlegada == null && 'los machos en el lote',
    !form.observaciones.trim() && 'las observaciones',
  ].filter((x): x is string => !!x)
  const avisoOrigen = faltaOrigen.length === 0 ? null
    : `${faltaOrigen.length === 1 && !/^(las|los) /.test(faltaOrigen[0]) ? 'Falta' : 'Faltan'} ${faltaOrigen.length === 1 ? faltaOrigen[0] : `${faltaOrigen.slice(0, -1).join(', ')} y ${faltaOrigen.at(-1)}`}`

  // Lo mínimo indispensable (José), en el paso donde se escribe. null = todo bien
  function falta(p: number): string | null {
    if (p === 1) {
      if (!galpon) return 'Elige el galpón al que entran las aves'
      if (ocupados.has(galpon.id)) return `${galpon.nombre} ya tiene aves: sácalas antes de registrar otras`
      if (!linea) return 'Elige la línea genética'
      if (!fechaNacimiento) return 'Escribe la edad con que llegan o su fecha de nacimiento'
      if (fechaNacimiento > form.fecha_inicio) return 'La fecha de nacimiento no puede ser después de la entrada'
      if (edadASemanas(Number(form.edad) || 0, form.edad_unidad) > 120) return 'La edad al llegar no puede pasar de 120 semanas'
      if (!(contadas > 0)) return 'Escribe cuántas aves entraron'
      if (muertasLlegada >= contadas) return 'Las muertas en el transporte no pueden ser tantas como las contadas'
    }
    if (p === 2) {
      if (!form.origen_aves.trim()) return 'Escribe el proveedor para controlar el precio'
      if (pesoLlegada != null && !(pesoLlegada > 0)) return 'El peso promedio al llegar es un número mayor que cero, en gramos'
      if (uniformidadLlegada != null && !(uniformidadLlegada >= 0 && uniformidadLlegada <= 100)) return 'La uniformidad al llegar va de 0 a 100 %'
      if (machosLlegada != null && !(machosLlegada >= 0 && machosLlegada <= 100)) return 'Los machos en el lote van de 0 a 100 %'
    }
    if (p === 3) {
      if (!form.alimento_id) return 'Elige el alimento con que empiezan las aves'
      if (!consumoKg || !(consumoKg > 0)) return 'Escribe el consumo de las aves'
      if (!form.consumo_hasta) return 'Pon hasta cuándo rige el consumo'
      if (form.consumo_hasta < form.fecha_inicio) return 'El consumo no puede regir hasta antes de la entrada de las aves'
    }
    if (p === 4) {
      if (form.semana_postura.trim() !== '' && !(semanaPostura >= 1 && semanaPostura <= 120)) return 'La semana en que empiezan a poner va de 1 a 120'
      if (fechaSalida && fechaSalida <= form.fecha_inicio) return 'La salida debe ser después de la entrada'
      if (form.guardar_plantilla && !nombrePlantilla) return 'Ponle un nombre a la configuración que vas a guardar'
    }
    return null
  }

  /** Va a un paso: hacia atrás siempre; hacia adelante, solo si los anteriores están completos */
  function irA(destino: number) {
    for (let p = 1; p < destino; p++) {
      const f = falta(p)
      if (f) { toast.error(f); setPaso(p); return }
    }
    if (paso === 2 && destino > 2 && avisoOrigen) toast.warning(`${avisoOrigen}. Puedes seguir y completarlo después.`)
    setPaso(destino)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (paso < PASOS.length) { irA(paso + 1); return }
    for (const p of [1, 2, 3, 4]) {
      const f = falta(p)
      if (f) { toast.error(f); setPaso(p); return }
    }
    if (!galpon || !consumoKg) return

    setLoading(true)
    const metasLote = metasParaGuardarLote(
      { ...Object.fromEntries(Object.entries(sugerida).map(([k, v]) => [k, String(v)])), ...form.metas }, form.proposito, form.llegada)
    if (metasLote && ventaManual && metasLote.semanaVenta != null) metasLote.semanaVentaManual = 1
    const n = (v: string) => (v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null)
    // El alimento con que arrancan: uno de los ya registrados en Alimento (CB-63)
    const alimentoId = form.alimento_id
    const { data, error } = await supabase.from('lotes_aves').insert({
      finca_id: fincaId,
      instalacion_id: galpon.id,
      nombre: galpon.nombre,
      area_galpon_m2: area,
      llegada: form.llegada,
      proposito: form.proposito,
      linea_genetica: linea,
      referencia_id: form.referencia_id || null,
      fecha_inicio: form.fecha_inicio,
      fecha_nacimiento: fechaNacimiento,
      aves_iniciales: aves,
      aves_actuales: aves,
      aves_contadas: contadas,
      aves_facturadas: n(form.aves_facturadas),
      aves_muertas_llegada: n(form.aves_muertas_llegada),
      estado: enPostura ? 'activo' : 'preparacion',
      // Si llegan poniendo, la postura empezó con su llegada; en levante y venta no hay postura.
      // En los demás es la fecha esperada: la postura se configura al marcar su inicio.
      fecha_inicio_postura: enPostura ? form.fecha_inicio : pidePostura ? fechaPostura : null,
      fecha_salida_programada: fechaSalida || null,
      // Las que llegan poniendo toman el pico y el ciclo de sus metas
      meta_postura_pct: enPostura ? (metasLote?.pico ?? null) : null,
      semanas_ciclo_postura: enPostura ? (metasLote?.semanasCiclo ?? semanasProduccion ?? null) : null,
      metas_lote: metasLote,
      origen_aves: nombreRecordado(form.origen_aves, origenes) || null,
      peso_llegada_g: pesoLlegada,
      uniformidad_llegada_pct: uniformidadLlegada,
      vacunas_llegada: form.vacunas_llegada.trim() || null,
      factura_remision: form.factura_remision.trim() || null,
      machos_pct: machosLlegada,
      observaciones: form.observaciones.trim() || null,
      // Lo que comen desde el primer día: con esto ya se puede registrar el día
      alimento_activo_id: alimentoId,
      consumo_activo_kg: consumoKg,
    }).select().single()

    if (!error && data) {
      const extras: PromiseLike<unknown>[] = []
      // El consumo del día de entrada queda en su registro, como cualquier consumo
      extras.push(supabase.from('produccion_diaria_aves').insert({
        lote_id: data.id, finca_id: fincaId, fecha: form.fecha_inicio, alimento_kg: consumoKg, tipo_alimento_id: alimentoId, consumo_hasta: form.consumo_hasta, muertes: 0,
      }))
      // El costo es del lote completo (José): queda en Finanzas
      if (costo > 0) extras.push(supabase.from('costos_lote_aves').insert({
        lote_id: data.id, finca_id: fincaId, fecha: form.fecha_inicio, categoria: 'pollitas',
        descripcion: `Compra de ${aves.toLocaleString('es-CO')} aves - ${data.nombre}`, monto: costo,
      }))
      if (form.registrar_vacio && form.vacio.fecha_inicio) extras.push(supabase.from('vacios_sanitarios').insert({
        finca_id: fincaId, instalacion_id: galpon.id, fecha_inicio: form.vacio.fecha_inicio, fecha_fin: form.vacio.fecha_fin || null,
        producto: form.vacio.producto.trim() || null, dosis: form.vacio.dosis.trim() || null,
        aplicaciones: n(form.vacio.aplicaciones), control_roedores: form.vacio.control_roedores,
        control_insectos: form.vacio.control_insectos, cambio_cama: form.vacio.cambio_cama, responsable: form.vacio.responsable.trim() || null,
      }))
      // Los recordatorios del lote quedan como tareas (luego llegan por WhatsApp)
      const tareas = recordatoriosDelLote({
        galpon: galpon.nombre, proposito: form.proposito, llegada: form.llegada,
        fechaPostura: pidePostura ? fechaPostura : null, fechaSalida: fechaSalida || null, cfg, hoy: hoyLocal(),
      })
      if (tareas.length) extras.push(supabase.from('tareas_operarios').insert(tareas.map(t => ({ ...t, finca_id: fincaId, instalacion_id: galpon.id }))))
      if (form.guardar_plantilla) extras.push(supabase.from('plantillas_lote_aves').insert({
        finca_id: fincaId, nombre: nombrePlantilla, linea_genetica: linea, referencia_id: form.referencia_id || null,
        proposito: form.proposito, estado_llegada: enPostura ? 'activo' : 'preparacion',
        edad_llegada_semanas: edadASemanas(Number(form.edad) || 0, form.edad_unidad),
        semana_salida: form.semana_salida.trim() !== '' ? Number(form.semana_salida) : null,
        semanas_ciclo_postura: metasLote?.semanasCiclo ?? null, meta_postura_pct: metasLote?.pico ?? null,
      }).then(({ error: errP }) => {
        if (errP) toast.error(errP.code === '23505' ? `Ya hay una configuración llamada "${nombrePlantilla}": no se guardó` : 'No se pudo guardar la configuración')
      }))
      await Promise.all(extras)
    }

    setLoading(false)
    if (error) { toast.error(error.code === '23505' ? `${galpon.nombre} ya tiene aves` : 'Error al registrar las aves'); return }
    toast.success(`${aves.toLocaleString('es-CO')} aves registradas en ${data.nombre}`)
    // CB-133: si ya se compraron aves de esta línea a otro proveedor, avisa cuál cuesta menos por ave (solo quien ve dinero)
    if (verDinero && costo > 0) {
      const aviso = await avisoDeAves(createClient(), fincaId, linea)
      if (aviso) toast.info(aviso, { duration: 15000 })
    }
    avisarCambioRegistro()
    onCreated(data)
    onClose()
  }

  /** La marca de los datos importantes: no es la de obligatorio, y se va al escribirlos */
  const importante = (vacio: boolean) => vacio && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[0.6875rem] font-medium text-sky-800">Importante</span>
  const boton = (activo: boolean) => cn('rounded-lg border p-2.5 text-left transition-colors disabled:opacity-40', activo ? 'border-green-600 bg-green-50' : 'border-gray-200 hover:border-gray-300')

  return (
    <>
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle><Ic n="ave" /> Registrar aves en un galpón</DialogTitle>
        </DialogHeader>

        {galpones.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            La finca todavía no tiene galpones. Regístralos en <strong>Editar galpones</strong> y vuelve aquí.
          </p>
        ) : libres.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Todos los galpones tienen aves. Para registrar otras, saca primero las de un galpón o agrega uno nuevo en <strong>Editar galpones</strong>.
          </p>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <ol className="grid grid-cols-4 gap-2">
              {PASOS.map((t, i) => (
                <li key={t}>
                  <button type="button" aria-current={paso === i + 1 ? 'step' : undefined} onClick={() => irA(i + 1)}
                    className={cn('h-full w-full border-t-4 pt-2 text-left text-xs leading-tight font-semibold sm:text-sm', paso > i ? 'border-monte' : 'border-gray-200', paso === i + 1 ? 'text-tinta' : 'text-gray-500')}>
                    {i + 1}. {t}
                  </button>
                </li>
              ))}
            </ol>
            <div className="grid grid-cols-2 gap-4">
              {paso === 1 && (<>
              {plantillas.length > 0 && (
                <div className="col-span-2 space-y-1 rounded-lg bg-green-50/60 p-3">
                  <Label>Usar una configuración guardada</Label>
                  <div className="flex gap-2">
                    <Select value={form.plantilla_id} onValueChange={v => aplicarPlantilla(v ?? SIN_PLANTILLA)}
                      items={{ [SIN_PLANTILLA]: 'Llenar a mano', ...Object.fromEntries(plantillas.map(p => [p.id, p.nombre])) }}>
                      <SelectTrigger className="min-w-0 flex-1 bg-white"><SelectValue /></SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectItem value={SIN_PLANTILLA}>Llenar a mano</SelectItem>
                        {plantillas.map(p => <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form.plantilla_id !== SIN_PLANTILLA && (
                      <button type="button" onClick={borrarPlantilla} title="Borrar esta configuración" className="shrink-0 rounded-lg px-2 text-gray-400 hover:bg-red-50 hover:text-red-600">
                        <Ic n="borrar" className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1 · Cómo llegan */}
              <div className="col-span-2 space-y-1">
                <Label>¿Cómo llegan las aves? *</Label>
                <div className="grid grid-cols-3 gap-2">
                  {LLEGADAS.map(o => (
                    <button key={o.v} type="button" onClick={() => elegirLlegada(o.v)} aria-pressed={form.llegada === o.v} className={boton(form.llegada === o.v)}>
                      <p className="text-sm font-semibold text-gray-800">{o.t}</p>
                      <p className="text-[0.6875rem] leading-snug text-gray-500">{o.d}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2 · Para qué entran */}
              <div className="col-span-2 space-y-1">
                <Label>¿Para qué entran? *</Label>
                <div className="grid grid-cols-3 gap-2">
                  {PROPOSITOS.map(o => (
                    <button key={o.v} type="button" disabled={o.v === 'venta_levante' && enPostura} onClick={() => elegirProposito(o.v)}
                      aria-pressed={form.proposito === o.v} className={boton(form.proposito === o.v)}>
                      <p className="text-sm font-semibold text-gray-800">{o.t}</p>
                      <p className="text-[0.6875rem] leading-snug text-gray-500">{DESCRIPCION_PROPOSITO[o.v]}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3 · Galpón y su vacío sanitario */}
              <div className="col-span-2 space-y-1">
                <Label>Galpón *</Label>
                <Select value={form.instalacion_id} onValueChange={v => set('instalacion_id', v ?? '')} items={Object.fromEntries(galpones.map(g => [g.id, g.nombre]))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar galpón..." /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {galpones.map(g => (
                      <SelectItem key={g.id} value={g.id} disabled={ocupados.has(g.id)}>
                        {g.nombre}{g.area_m2 != null ? ` · ${Number(g.area_m2).toLocaleString('es-CO')} m²` : ''}
                        {ocupados.has(g.id) ? ' · con aves' : vacioSanitario[g.id] ? ` · vacío sanitario hasta ${fechaLarga(vacioSanitario[g.id])}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {vacioHasta && <p className="text-xs text-amber-700">{galpon?.nombre} está en vacío sanitario hasta el {fechaLarga(vacioHasta)}. No impide registrar las aves.</p>}
                <label className="flex items-center gap-2 pt-1 text-sm text-gray-700">
                  <input type="checkbox" className="accent-green-700" checked={form.registrar_vacio} onChange={e => set('registrar_vacio', e.target.checked)} />
                  Anotar el vacío sanitario que se le hizo al galpón
                </label>
                {form.registrar_vacio && (
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-2.5">
                    <label className="text-xs text-gray-600">Desde<Input type="date" className="mt-0.5 h-8 bg-white" value={form.vacio.fecha_inicio} onChange={e => setVacio('fecha_inicio', e.target.value)} /></label>
                    <label className="text-xs text-gray-600">Hasta<Input type="date" className="mt-0.5 h-8 bg-white" value={form.vacio.fecha_fin} onChange={e => setVacio('fecha_fin', e.target.value)} /></label>
                    <label className="text-xs text-gray-600">Producto<Input className="mt-0.5 h-8 bg-white" value={form.vacio.producto} onChange={e => setVacio('producto', e.target.value)} /></label>
                    <label className="text-xs text-gray-600">Dosis<Input className="mt-0.5 h-8 bg-white" value={form.vacio.dosis} onChange={e => setVacio('dosis', e.target.value)} /></label>
                    <label className="text-xs text-gray-600">Aplicaciones<Input type="number" min="0" className="mt-0.5 h-8 bg-white" value={form.vacio.aplicaciones} onChange={e => setVacio('aplicaciones', e.target.value)} /></label>
                    <label className="text-xs text-gray-600">Quién lo hizo<Input className="mt-0.5 h-8 bg-white" value={form.vacio.responsable} onChange={e => setVacio('responsable', e.target.value)} /></label>
                    <div className="col-span-2 flex flex-wrap gap-3 text-xs text-gray-700">
                      {([['control_roedores', 'Control de roedores'], ['control_insectos', 'Control de insectos'], ['cambio_cama', 'Cambio de cama']] as const).map(([k, t]) => (
                        <label key={k} className="flex items-center gap-1"><input type="checkbox" checked={form.vacio[k]} onChange={e => setVacio(k, e.target.checked)} /> {t}</label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 4 · Línea genética y su guía */}
              <div className="col-span-2 space-y-1">
                <Label>Línea genética *</Label>
                <Select value={form.linea_genetica} onValueChange={v => set('linea_genetica', v ?? '')} items={Object.fromEntries(lineasFinca.map(l => [l, l === OTRA ? 'Otra (escribirla)' : l]))}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent>{lineasFinca.map(l => <SelectItem key={l} value={l}>{l === OTRA ? 'Otra (escribirla)' : l}</SelectItem>)}</SelectContent>
                </Select>
                {form.linea_genetica === OTRA && <Input className="mt-1" placeholder="Nombre de la línea" value={form.linea_otra} onChange={e => set('linea_otra', e.target.value)} />}
              </div>
              <div className="col-span-2 empty:hidden">
                <ProgramaDelGalpon fincaId={fincaId} lineaGenetica={linea} value={form.referencia_id}
                  onChange={v => set('referencia_id', v)} />
              </div>
              <div className="col-span-2 empty:hidden">
                <LoNormalDeLaLinea referenciaId={form.referencia_id || null} aves={aves || null} />
              </div>

              {/* 5 · Entrada y edad */}
              <div className="space-y-1">
                <Label>Fecha de entrada *</Label>
                <Input type="date" value={form.fecha_inicio} max={hoyLocal()} onChange={e => set('fecha_inicio', e.target.value)} />
              </div>
              <EdadAlLlegarInput obligatoria valor={form.edad} unidad={form.edad_unidad}
                onChange={(valor, unidad) => setForm(p => ({ ...p, edad: valor, edad_unidad: unidad, fecha_nacimiento: '' }))}
                placeholder={form.edad_unidad === 'dias' ? 'Ej: 1' : 'Ej: 17'}
                ayuda={fechaNacimiento ? `Nacieron hacia el ${fechaLarga(fechaNacimiento)}.` : undefined} />
              <div className="col-span-2 space-y-1">
                <Label className="text-xs text-gray-600">O la fecha de nacimiento</Label>
                <Input type="date" className="w-48" value={form.fecha_nacimiento} max={form.fecha_inicio} onChange={e => cambiarNacimiento(e.target.value)} />
              </div>

              {/* 6 · Aves */}
              <div className="space-y-1">
                <Label>Aves que entraron (contadas) *</Label>
                <Input type="number" min="1" placeholder="Ej: 5000" value={form.aves_iniciales} onChange={e => set('aves_iniciales', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Aves facturadas</Label>
                <Input type="number" min="0" placeholder="Las de la factura" value={form.aves_facturadas} onChange={e => set('aves_facturadas', e.target.value)} />
                {facturadas > 0 && contadas > 0 && facturadas !== contadas && (
                  <p className="text-xs text-amber-700">{Math.abs(facturadas - contadas).toLocaleString('es-CO')} {facturadas > contadas ? 'menos de las facturadas' : 'más de las facturadas'}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Muertas en el transporte</Label>
                <Input type="number" min="0" value={form.aves_muertas_llegada} onChange={e => set('aves_muertas_llegada', e.target.value)} />
                {contadas > 0 && (
                  <p className={cn('text-xs', muertasLlegada >= contadas ? 'text-red-600' : 'text-gray-500')}>
                    {muertasLlegada >= contadas ? 'No pueden ser tantas como las contadas' : <>Aves vivas: <strong>{aves.toLocaleString('es-CO')}</strong> · con ellas arranca el galpón</>}
                  </p>
                )}
              </div>
              <div className={cn('col-span-2 rounded-lg px-3 py-2 text-xs', densidad && densidad > cfg.densidadMaxAvesM2 ? 'bg-amber-50 text-amber-800' : 'bg-gray-50 text-gray-600')}>
                {area != null
                  ? <>Galpón de {area.toLocaleString('es-CO')} m²{densidad ? <> · <strong>{densidad.toLocaleString('es-CO', { maximumFractionDigits: 2 })} aves/m²</strong>{densidad > cfg.densidadMaxAvesM2 ? ` · pasa de lo recomendado (${cfg.densidadMaxAvesM2} aves/m²)` : ''}</> : ''}</>
                  : 'Este galpón no tiene medida registrada: agrégala en Editar galpones.'}
              </div>

              </>)}

              {/* CB-165: los datos de origen, en su propio paso. Solo el proveedor bloquea */}
              {paso === 2 && (<>
              {/* CB-133: el proveedor es obligatorio, para comparar el costo por ave */}
              <div className="col-span-2 space-y-1"><Label>Proveedor o incubadora *</Label><CampoConMemoria value={form.origen_aves} opciones={origenes} recientes={3} onChange={v => set('origen_aves', v)} /></div>
              <div className="space-y-1 self-end">
                <Label htmlFor="lote-peso">Peso promedio al llegar (g) {importante(pesoLlegada == null)}</Label>
                <Input id="lote-peso" inputMode="decimal" placeholder="Ej: 1350" value={form.peso_llegada_g} onChange={e => set('peso_llegada_g', e.target.value)} />
              </div>
              <div className="space-y-1 self-end">
                <Label htmlFor="lote-uniformidad">Uniformidad al llegar (%) {importante(uniformidadLlegada == null)}</Label>
                <Input id="lote-uniformidad" inputMode="decimal" placeholder="Ej: 85" value={form.uniformidad_llegada_pct} onChange={e => set('uniformidad_llegada_pct', e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1"><Label>Vacunas que traen {importante(!form.vacunas_llegada.trim())}</Label>
                {/* CB-74: de la lista de la finca, para que cuenten en su esquema de vacunación */}
                <div className="flex flex-wrap gap-1">
                  {vacunasFinca.map(v => {
                    const marcadas = form.vacunas_llegada.split(',').map(x => x.trim()).filter(Boolean)
                    const on = marcadas.some(x => normalizarVacuna(x) === normalizarVacuna(v.nombre))
                    return <button key={v.nombre} type="button" aria-pressed={on}
                      onClick={() => set('vacunas_llegada', (on ? marcadas.filter(x => normalizarVacuna(x) !== normalizarVacuna(v.nombre)) : [...marcadas, v.nombre]).join(', '))}
                      className={cn('rounded-full border px-2 py-0.5 text-xs', on ? 'border-green-700 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600')}>{on ? '✓ ' : ''}{v.nombre}</button>
                  })}
                  {puedeAgregarVacuna && !agregandoVacuna && <BotonMasVacuna chip onClick={() => setAgregandoVacuna(true)} />}
                </div>
                {agregandoVacuna && <FormAgregarVacuna conEsquema={false} onAgregar={agregarVacunaTraida} onCancelar={() => setAgregandoVacuna(false)} />}
                <Input placeholder="Ej: Marek, Newcastle + Bronquitis" value={form.vacunas_llegada} onChange={e => set('vacunas_llegada', e.target.value)} />
                <p className="text-xs text-gray-400">Cuentan como aplicadas el día de la llegada.</p></div>
              <div className="space-y-1 self-end">
                <Label htmlFor="lote-machos">Machos en el lote (%) {importante(machosLlegada == null)}</Label>
                <Input id="lote-machos" inputMode="decimal" placeholder="Error de sexaje" value={form.machos_pct} onChange={e => set('machos_pct', e.target.value)} />
              </div>
              <div className="space-y-1 self-end">
                <Label htmlFor="lote-factura">Factura o remisión</Label>
                <Input id="lote-factura" placeholder="Opcional" value={form.factura_remision} onChange={e => set('factura_remision', e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="lote-observaciones">Observaciones {importante(!form.observaciones.trim())}</Label>
                <Input id="lote-observaciones" placeholder="Cómo llegaron las aves" value={form.observaciones} onChange={e => set('observaciones', e.target.value)} />
              </div>
              <p className="col-span-2 text-xs text-gray-500">Lo marcado como importante conviene anotarlo el día de la llegada. Si no lo tienes, puedes seguir y completarlo después.</p>
              </>)}

              {paso === 3 && (<>
              {/* 6b · Lo que comen desde el primer día (CB-63): uno de los alimentos de la finca y su consumo */}
              <div className="col-span-2">
                <SugerenciaAlimento
                  manual={{ fechaNacimiento, referenciaId: form.referencia_id || null, linea, pesoG: pesoLlegada != null && pesoLlegada > 0 ? pesoLlegada : null, enPostura, nombre: 'este lote' }}
                  tipos={alimentos} elegidoId={form.alimento_id} onElegir={id => set('alimento_id', id)}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Label>Alimento *</Label>
                  {puedeAgregarVacuna && <button type="button" className="text-xs font-medium text-monte underline" onClick={() => setModalAlimento(true)}>+ Alimento</button>}
                </div>
                <Select value={form.alimento_id} onValueChange={v => set('alimento_id', v ?? '')}
                  items={Object.fromEntries(alimentos.map(a => [a.id, a.nombre]))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {alimentos.map(a => <SelectItem key={a.id} value={a.id}>{a.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="lote-consumo">Consumo *</Label>
                  <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs">
                    {([['g_ave', 'g por ave al día'], ['kg', 'kg del galpón']] as const).map(([m, t]) => (
                      <button key={m} type="button" onClick={() => set('consumo_modo', m)}
                        className={cn('rounded-md px-2 py-1', form.consumo_modo === m ? 'bg-white font-medium shadow-sm' : 'text-gray-500')}>{t}</button>
                    ))}
                  </div>
                </div>
                <Input id="lote-consumo" type="number" min="0" step="any"
                  placeholder={consumoGuia != null ? String(consumoGuia) : form.consumo_modo === 'g_ave' ? 'Ej: 112' : 'Ej: 50'}
                  value={form.consumo} onChange={e => set('consumo', e.target.value)} />
                <p className="text-xs text-gray-500">
                  {form.consumo_modo === 'g_ave' && consumoKg != null && consumoKg > 0 && <>= <strong>{consumoKg.toLocaleString('es-CO', { maximumFractionDigits: 2 })} kg/día</strong> para {aves.toLocaleString('es-CO')} aves. </>}
                  {form.consumo_modo === 'kg' && gAveConsumo != null && <>= <strong>{gAveConsumo.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g por ave</strong> para {aves.toLocaleString('es-CO')} aves. </>}
                  {consumoGuia != null && <>La guía dice {gramosGuia!.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g por ave. <button type="button" className="font-medium text-green-800 hover:underline" onClick={() => set('consumo', String(consumoGuia))}>Usar</button></>}
                </p>
                <MensajeGuia gAve={gAveConsumo} guia={gramosGuia} semana={referencia.size > 0 ? semanaLlegada : null} sinGuia={!!linea && !form.referencia_id} />
              </div>
              <div className="col-span-2 space-y-1 sm:col-span-1">
                <Label htmlFor="lote-consumo-hasta">Rige hasta * <Info className="ml-1">Dos días antes se avisa para cambiarlo.</Info></Label>
                <Input id="lote-consumo-hasta" type="date" min={form.fecha_inicio} value={form.consumo_hasta} onChange={e => set('consumo_hasta', e.target.value)} />
              </div>

              </>)}

              {paso === 4 && (<>
              {verDinero && (
                <div className="space-y-1">
                  <Label>Costo del lote</Label>
                  <CurrencyInput placeholder="Total pagado" value={form.costo_total} onValueChange={v => set('costo_total', v ?? '')} />
                  <p className="text-xs text-gray-400">{costo > 0 && aves > 0 ? `Sale a ${Math.round(costo / aves).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })} por ave · ` : ''}Queda en Finanzas</p>
                </div>
              )}
              {/* 7 · Las fechas de su propósito (José, punto 4) */}
              <div className="col-span-2">
                <p className="text-sm font-medium text-gray-700"><Ic n="calendario" /> Fechas del lote</p>
              </div>
              {pidePostura && (
                <div className="space-y-1">
                  <Label>¿En qué semana de vida empiezan a poner?</Label>
                  <Input type="number" min="1" max="120" placeholder={String(semanaPosturaGuia)} value={form.semana_postura} onChange={e => set('semana_postura', e.target.value)} />
                  <p className="text-xs text-gray-400">
                    {fechaPostura ? `Hacia el ${fechaLarga(fechaPostura)}. ` : ''}{semanaInicioPostura(referencia) != null && !form.semana_postura ? 'La propone la guía. ' : ''}
                  </p>
                </div>
              )}
              <div className="space-y-1">
                <Label>{form.proposito === 'ciclo_completo' ? 'Semana en que termina la producción' : 'Semana de vida en que se venden'}</Label>
                <Input type="number" min="1" max="130" placeholder={semanaSalidaDefecto ? String(semanaSalidaDefecto) : 'Ej: 40'} value={form.semana_salida}
                  onChange={e => { setSalidaManual(false); set('semana_salida', e.target.value) }} />
              </div>
              <div className="space-y-1">
                <Label>{form.proposito === 'ciclo_completo' ? 'Fecha de salida' : 'Fecha aproximada de venta'}</Label>
                <Input type="date" value={fechaSalida} onChange={e => { setSalidaManual(true); set('fecha_salida', e.target.value) }} />
                <p className="text-xs text-gray-400">
                  {semanasProduccion != null && semanasProduccion > 0 ? `${semanasProduccion} semanas de producción. ` : ''}
                </p>
              </div>

              {/* 8 · Las metas ya no van aquí (CB-78): se ven y se cambian en Producción → Metas */}
              <p className="col-span-2 border-t pt-3 text-xs text-gray-500">
                <Ic n="meta" /> Las metas del lote quedan con lo que propone la guía. Las ves y las cambias en Producción → <strong>Metas</strong>.
              </p>

              {avisoOrigen && (
                <p className="col-span-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  {avisoOrigen}. Puedes registrar las aves así y completarlo después en Configurar lote → Editar datos del lote.
                </p>
              )}

              <div className="col-span-2 space-y-2 border-t pt-3">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" className="accent-green-700" checked={form.guardar_plantilla} onChange={e => set('guardar_plantilla', e.target.checked)} />
                  Guardar esta configuración para los próximos lotes
                </label>
                {form.guardar_plantilla && (
                  <Input placeholder="Nombre, ej: Lohmann polla de levante · ciclo completo" value={form.nombre_plantilla} onChange={e => set('nombre_plantilla', e.target.value)} />
                )}
              </div>
              </>)}
            </div>
            <DialogFooter>
              {paso === 1
                ? <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                : <Button type="button" variant="outline" onClick={() => setPaso(paso - 1)}>Atrás</Button>}
              <Button type="submit" disabled={loading}>{paso < PASOS.length ? `Seguir a ${PASOS[paso]}` : loading ? 'Registrando...' : 'Registrar aves'}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
    {puedeAgregarVacuna && (
      <CrearTipoAlimentoModal open={modalAlimento} onClose={() => setModalAlimento(false)} fincaId={fincaId} tipoExistente={null} onCreated={recargarAlimentos} />
    )}
    </>
  )
}
