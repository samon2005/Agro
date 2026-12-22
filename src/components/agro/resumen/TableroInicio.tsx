'use client'

import { PlegableMovil } from '@/components/ui/plegable-movil'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { Widget, Cuadricula, ANCHO, AccionWidget } from '@/components/ui/widgets/Widget'
import { Anillo, BarraMeta, Cifra } from '@/components/ui/widgets/Medidores'
import { CalendarioMes } from '@/components/ui/widgets/Calendario'
import { type AlertaBandeja } from '@/components/ui/widgets/Alertas'
import { CurvaArea } from '@/components/ui/widgets/Curva'
import { pesosCompacto } from '@/components/ui/graficos/paleta'
import RadarGalpones from '@/components/agro/aves/resumen/RadarGalpones'
import { aFechaLocal, hoyLocal } from '@/lib/fechas'
import { semanaDelLote } from '@/lib/postura'
import { cargarFinanzasFinca } from '@/lib/finanzas'
import { recalcularStockAlimentoAves, leerStockAlimentoAves, esDeInventario, type StockAlimentoAves } from '@/lib/inventario'
import { ESPECIES_FINCA, nombreSeccion, type EspecieFinca } from '@/lib/especies'
import { usoCorralLabel } from '@/lib/instalaciones'
import Atajos from '@/components/agro/resumen/Atajos'
import EntradaResumen, { type CifraEntrada } from '@/components/agro/resumen/EntradaResumen'
import NavesResumen, { resumenNaves } from '@/components/agro/resumen/NavesResumen'
import CierreSemanal from '@/components/agro/resumen/CierreSemanal'
import CierreSemanalCerdos from '@/components/agro/resumen/CierreSemanalCerdos'
import PanelCerdos from '@/components/agro/resumen/PanelCerdos'
import MetasCerdosFrenteReal from '@/components/agro/resumen/MetasCerdosFrenteReal'
import { metaDeFecha } from '@/lib/metasPostura'
import { useGuias } from '@/lib/useGuias'
import { useBaseFinca } from '@/lib/useBaseFinca'
import { cargarAlimentosSinPrecio, quienYCuando, type AlimentoSinPrecio } from '@/lib/precioAlimento'
import { leerConfigAves } from '@/lib/configAves'
import type { Database } from '@/types/database'
import { usePermisos } from '@/components/agro/RolProvider'

type Finca = Pick<Database['public']['Tables']['fincas']['Row'], 'id' | 'nombre' | 'municipio' | 'departamento' | 'area_valor' | 'area_unidad' | 'tipo_produccion'> & { config_aves?: Database['public']['Tables']['fincas']['Row']['config_aves'] }
type Instalacion = Database['public']['Tables']['instalaciones']['Row']
type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type LoteCerdos = Database['public']['Tables']['lotes_cerdos']['Row']
type LotePollo = Database['public']['Tables']['lotes_pollo']['Row']

interface DiaFinca { fecha: string; lote: string; huevos: number; aves: number | null; muertes: number; alimentoKg: number; especie: EspecieFinca; rotos?: number; podridos?: number; sucios?: number }

export interface DatosInicio {
  instalaciones: Instalacion[]
  aves: LoteAves[]
  cerdos: LoteCerdos[]
  pollos: LotePollo[]
  dias: DiaFinca[]
  stock: StockAlimentoAves[]
  dinero: { fecha: string; ingreso: number; costo: number; especie: EspecieFinca }[]
  inventario: { total: number; bajos: number }
  vacioSanitario: Record<string, string>
  /** Cerdas del pie de cría en cada nave (id de la nave → cuántas) */
  cerdasPorUbicacion?: Record<string, number>
  /** CB-154: alimentos activos que todavía no tienen precio por bulto */
  sinPrecio?: AlimentoSinPrecio[]
}

type Periodo = 'mes' | 'anterior' | 'anio' | 'todo'
const PERIODOS: { id: Periodo; t: string }[] = [
  { id: 'mes', t: 'Este mes' }, { id: 'anterior', t: 'Mes pasado' }, { id: 'anio', t: 'Este año' }, { id: 'todo', t: 'Todo' },
]

const n1 = (v: number) => v.toLocaleString('es-CO', { maximumFractionDigits: 1 })
const etiquetaDia = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const restar = (f: string, n: number) => aFechaLocal(new Date(new Date(f + 'T00:00:00').getTime() - n * 86_400_000))

/**
 * El inicio de la finca como un tablero: alertas arriba, los cuatro números
 * del día, la producción del mes, el dinero, cada galpón o corral con su
 * estado, el alimento en bodega, el perfil frente a la guía y el calendario.
 */
export default function TableroInicio<F extends Finca>({ finca, fincas, nombre, avisos, onEditarFinca, onEditarOtra }: {
  finca: F
  nombre: string
  /** Lo que va debajo de la entrada (avisos de la finca) */
  avisos?: React.ReactNode
  fincas: F[]
  onEditarFinca: () => void
  onEditarOtra: (f: F) => void
}) {
  const [datos, setDatos] = useState<{ fincaId: string; d: DatosInicio } | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const especies = (finca.tipo_produccion ?? []) as EspecieFinca[]
  const hayAves = especies.includes('aves_ponedoras')
  const hoy = hoyLocal()
  // Con varias especies el resumen se ve por especie, no todo junto
  const [vistaElegida, setVista] = useState<EspecieFinca | null>(null)
  const vista = vistaElegida && especies.includes(vistaElegida) ? vistaElegida : especies[0] ?? null

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    const desde = restar(hoy, 59)
    ;(async () => {
      if (hayAves) await recalcularStockAlimentoAves(supabase, finca.id)
      const [inst, aves, cerdos, pollos, prodAves, nutCerdos, mortCerdos, prodPollo, stock, fin, inv, cerrados, cerdas, sinPrecio] = await Promise.all([
        supabase.from('instalaciones').select('*').eq('finca_id', finca.id),
        especies.includes('aves_ponedoras') ? supabase.from('lotes_aves').select('*').eq('finca_id', finca.id).in('estado', ['activo', 'preparacion']) : Promise.resolve({ data: [] as LoteAves[] }),
        especies.includes('cerdos') ? supabase.from('lotes_cerdos').select('*').eq('finca_id', finca.id).eq('estado', 'activo') : Promise.resolve({ data: [] as LoteCerdos[] }),
        especies.includes('pollo_engorde') ? supabase.from('lotes_pollo').select('*').eq('finca_id', finca.id).eq('estado', 'activo') : Promise.resolve({ data: [] as LotePollo[] }),
        especies.includes('aves_ponedoras') ? supabase.from('produccion_diaria_aves').select('lote_id, fecha, huevos_totales, aves_en_dia, muertes, alimento_kg, huevos_rotos, huevos_sucios, huevos_podridos').eq('finca_id', finca.id).gte('fecha', desde) : Promise.resolve({ data: [] }),
        especies.includes('cerdos') ? supabase.from('nutricion_diaria_cerdos').select('lote_id, fecha, alimento_kg, consumo_real_kg').eq('finca_id', finca.id).gte('fecha', desde) : Promise.resolve({ data: [] }),
        especies.includes('cerdos') ? supabase.from('mortalidad_cerdos').select('lote_id, fecha, cantidad').eq('finca_id', finca.id).gte('fecha', desde) : Promise.resolve({ data: [] }),
        especies.includes('pollo_engorde') ? supabase.from('produccion_diaria_pollo').select('lote_id, fecha, alimento_kg, muertes').eq('finca_id', finca.id).gte('fecha', desde) : Promise.resolve({ data: [] }),
        hayAves ? leerStockAlimentoAves(supabase, finca.id) : Promise.resolve([] as StockAlimentoAves[]),
        especies.length > 0 ? cargarFinanzasFinca(supabase, finca.id, especies) : Promise.resolve({ costos: [], ingresos: [], lotes: [] }),
        supabase.from('inventario').select('cantidad_actual, cantidad_minima, tipo_alimento_aves_id, tipo_alimento_cerdos_id, tipo_alimento_pollo_id, inventario_categorias(nombre)').eq('finca_id', finca.id),
        hayAves ? supabase.from('lotes_aves').select('instalacion_id, vacio_sanitario_hasta').eq('finca_id', finca.id).in('estado', ['vendido', 'finalizado']).gt('vacio_sanitario_hasta', hoy) : Promise.resolve({ data: [] as { instalacion_id: string | null; vacio_sanitario_hasta: string | null }[] }),
        especies.includes('cerdos') ? supabase.from('reproductoras_cerdos').select('ubicacion_id').eq('finca_id', finca.id).neq('estado', 'descartada') : Promise.resolve({ data: [] as { ubicacion_id: string | null }[] }),
        hayAves ? cargarAlimentosSinPrecio(supabase, finca.id) : Promise.resolve([] as AlimentoSinPrecio[]),
      ])
      if (!vigente) return
      const dias: DiaFinca[] = [
        ...((prodAves.data ?? []) as { lote_id: string; fecha: string; huevos_totales: number; aves_en_dia: number | null; muertes: number; alimento_kg: number; huevos_rotos: number | null; huevos_sucios: number | null; huevos_podridos: number | null }[])
          .map(p => ({ fecha: p.fecha, lote: p.lote_id, huevos: p.huevos_totales, aves: p.aves_en_dia, muertes: p.muertes ?? 0, alimentoKg: Number(p.alimento_kg ?? 0), especie: 'aves_ponedoras' as const, rotos: p.huevos_rotos ?? 0, sucios: p.huevos_sucios ?? 0, podridos: p.huevos_podridos ?? 0 })),
        ...((nutCerdos.data ?? []) as { lote_id: string; fecha: string; alimento_kg: number; consumo_real_kg: number | null }[]).map(n => ({ fecha: n.fecha, lote: n.lote_id, huevos: 0, aves: null, muertes: 0, alimentoKg: Number(n.consumo_real_kg ?? n.alimento_kg ?? 0), especie: 'cerdos' as const })),
        ...((mortCerdos.data ?? []) as { lote_id: string; fecha: string; cantidad: number }[]).map(m => ({ fecha: m.fecha, lote: m.lote_id, huevos: 0, aves: null, muertes: m.cantidad ?? 0, alimentoKg: 0, especie: 'cerdos' as const })),
        ...((prodPollo.data ?? []) as { lote_id: string; fecha: string; alimento_kg: number; muertes: number }[]).map(p => ({ fecha: p.fecha, lote: p.lote_id, huevos: 0, aves: null, muertes: p.muertes ?? 0, alimentoKg: Number(p.alimento_kg ?? 0), especie: 'pollo_engorde' as const })),
      ]
      const vacio: Record<string, string> = {}
      for (const c of cerrados.data ?? []) {
        if (c.instalacion_id && c.vacio_sanitario_hasta && (!vacio[c.instalacion_id] || vacio[c.instalacion_id] < c.vacio_sanitario_hasta)) vacio[c.instalacion_id] = c.vacio_sanitario_hasta
      }
      setDatos({
        fincaId: finca.id,
        d: {
          instalaciones: (inst.data ?? []).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true })),
          aves: (aves.data ?? []) as LoteAves[], cerdos: (cerdos.data ?? []) as LoteCerdos[], pollos: (pollos.data ?? []) as LotePollo[],
          dias, stock,
          dinero: [
            ...fin.ingresos.map(i => ({ fecha: i.fecha, ingreso: i.monto, costo: 0, especie: i.especie })),
            ...fin.costos.map(c => ({ fecha: c.fecha, ingreso: 0, costo: Number(c.monto), especie: c.especie })),
          ],
          inventario: { total: ((inv.data ?? []) as unknown as { cantidad_actual: number; cantidad_minima: number }[]).filter(esDeInventario).length, bajos: ((inv.data ?? []) as unknown as { cantidad_actual: number; cantidad_minima: number }[]).filter(esDeInventario).filter(i => Number(i.cantidad_minima) > 0 && Number(i.cantidad_actual) <= Number(i.cantidad_minima)).length },
          vacioSanitario: vacio,
          sinPrecio,
          cerdasPorUbicacion: (cerdas.data ?? []).reduce<Record<string, number>>((m, c) => {
            if (c.ubicacion_id) m[c.ubicacion_id] = (m[c.ubicacion_id] ?? 0) + 1
            return m
          }, {}),
        },
      })
    })()
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finca.id, especies.join(',')])

  const todo = datos?.fincaId === finca.id ? datos.d : null
  const d = todo && especies.length > 1 && vista ? datosDeEspecie(todo, vista) : todo
  const especiesVista = especies.length > 1 && vista ? [vista] : especies

  return (
    <div className="space-y-5">
      {!d ? <><Skeleton className="h-56 rounded-3xl" /><EsqueletoInicio /></> : (
        <ContenidoInicio key={vista ?? 'todo'} d={d} finca={finca} fincas={fincas} nombre={nombre} avisos={avisos} especies={especiesVista} periodo={periodo} setPeriodo={setPeriodo} onEditarFinca={onEditarFinca} onEditarOtra={f => onEditarOtra(f as F)}
          pestanas={especies.length > 1 ? (
            /* Varias especies: un resumen para cada una */
            <div role="tablist" aria-label="Resumen por especie" className="flex flex-wrap gap-2">
              {ESPECIES_FINCA.filter(e => especies.includes(e.value)).map(e => (
                <button key={e.value} type="button" role="tab" aria-selected={vista === e.value} onClick={() => setVista(e.value)}
                  className={cn('inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                    vista === e.value ? 'bg-white text-tinta' : 'bg-white/10 text-white hover:bg-white/20')}>
                  <Ic n={e.icon} className="size-4" /> {e.labelNav ?? e.label}
                </button>
              ))}
            </div>
          ) : undefined} />
      )}
    </div>
  )
}

export function ContenidoInicio({ d, finca, fincas, nombre, avisos, pestanas, especies, periodo, setPeriodo, onEditarFinca, onEditarOtra }: {
  d: DatosInicio; finca: Finca; fincas: Finca[]; nombre: string; avisos?: React.ReactNode; pestanas?: React.ReactNode; especies: EspecieFinca[]; periodo: Periodo; setPeriodo: (p: Periodo) => void
  onEditarFinca: () => void; onEditarOtra: (f: Finca) => void
}) {
  const hoy = hoyLocal()
  const ayer = restar(hoy, 1)
  const hayAves = especies.includes('aves_ponedoras')
  // Cada rol ve solo los recuadros de su trabajo (lib/roles)
  const p = usePermisos()
  // La guía de cada línea: la meta de hoy de un galpón sin meta propia sale de ella
  const guias = useGuias(d.aves)
  const base = useBaseFinca()
  // En una granja de cerdos los lugares son las naves (con sus corrales y las cerdas del pie de cría)
  const naves = !hayAves && especies.includes('cerdos')
    ? resumenNaves(d.instalaciones, d.cerdos, d.cerdasPorUbicacion ?? {})
    : null
  const lugarPlural = hayAves ? 'galpones' : naves ? 'naves' : 'galpones'
  // "naves ocupadas", "galpones ocupados"
  const femenino = lugarPlural === 'naves'

  // ── Animales y lugares ──
  const animales = d.aves.reduce((s, l) => s + l.aves_actuales, 0) + d.pollos.reduce((s, l) => s + l.pollos_actuales, 0)
    + (naves ? naves.animales : d.cerdos.reduce((s, l) => s + l.animales_actuales, 0))
  const ocupadas = { size: naves ? naves.ocupadas : new Set([...d.aves, ...d.cerdos].map(l => l.instalacion_id).filter(Boolean)).size }
  const lugares = naves ? naves.total : d.instalaciones.length

  // ── Producción de huevo ──
  const delDia = (f: string) => d.dias.filter(x => x.fecha === f)
  const huevosDe = (f: string) => delDia(f).reduce((s, x) => s + x.huevos, 0)
  const huevosHoy = huevosDe(hoy)
  const huevosAyer = huevosDe(ayer)
  const conAvesHoy = delDia(hoy).filter(x => x.aves)
  const posturaHoy = conAvesHoy.length ? (conAvesHoy.reduce((s, x) => s + x.huevos, 0) / conAvesHoy.reduce((s, x) => s + (x.aves ?? 0), 0)) * 100 : null
  // La meta de hoy de cada galpón en postura: la de su semana (lib/metasPostura)
  const metas = d.aves.filter(l => l.estado === 'activo').map(l => metaDeFecha(l, hoy, l.referencia_id ? guias.get(l.referencia_id) : undefined, base)?.pct).filter((x): x is number => x != null)
  const metaPostura = metas.length ? metas.reduce((a, b) => a + b, 0) / metas.length : null
  const activos = d.aves.filter(l => l.estado === 'activo').length
  // Hoy solo cuenta cuando todos los galpones en postura ya registraron: si no, parecería una caída
  const hoyCompleto = conAvesHoy.length >= activos
  const ultimos30 = Array.from({ length: 30 }, (_, i) => restar(hoy, 29 - i)).filter(f => f !== hoy || hoyCompleto)
  const serieHuevos = ultimos30.map(f => {
    const xs = delDia(f)
    return { x: etiquetaDia(f), y: xs.length ? xs.reduce((s, x) => s + x.huevos, 0) : null }
  })
  const serieAlimento = ultimos30.map(f => {
    const xs = delDia(f)
    return { x: etiquetaDia(f), y: xs.length ? Math.round(xs.reduce((s, x) => s + x.alimentoKg, 0) * 10) / 10 : null }
  })
  const muertes7 = d.dias.filter(x => x.fecha > restar(hoy, 7)).reduce((s, x) => s + x.muertes, 0)
  const muertes7Ant = d.dias.filter(x => x.fecha > restar(hoy, 14) && x.fecha <= restar(hoy, 7)).reduce((s, x) => s + x.muertes, 0)

  // ── Dinero ──
  const enPeriodo = (f: string) => {
    if (periodo === 'todo') return true
    if (periodo === 'anio') return f.slice(0, 4) === hoy.slice(0, 4)
    const mes = periodo === 'mes' ? hoy.slice(0, 7) : aFechaLocal(new Date(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 2, 1)).slice(0, 7)
    return f.slice(0, 7) === mes
  }
  const movs = d.dinero.filter(m => enPeriodo(m.fecha))
  const ingresos = movs.reduce((s, m) => s + m.ingreso, 0)
  const costos = movs.reduce((s, m) => s + m.costo, 0)
  const utilidad = ingresos - costos
  const meses = Array.from({ length: 6 }, (_, i) => aFechaLocal(new Date(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 6 + i, 1)).slice(0, 7))
  const utilidadMes = meses.map(m => d.dinero.filter(x => x.fecha.startsWith(m)).reduce((s, x) => s + x.ingreso - x.costo, 0))
  const mesActual = d.dinero.filter(x => x.fecha.startsWith(hoy.slice(0, 7))).reduce((s, x) => s + x.ingreso - x.costo, 0)

  // ── Alimento en bodega por galpón ──
  const stockPorTipo = new Map(d.stock.map(s => [s.tipo_alimento_id, s]))
  const bodega = d.aves.map(l => {
    const s = l.alimento_activo_id ? stockPorTipo.get(l.alimento_activo_id) ?? null : null
    const consumo = Number(l.consumo_activo_kg ?? 0)
    const diasAlcanza = s && consumo > 0 && s.bultos_disponibles > 0 ? Math.floor((s.bultos_disponibles * s.peso_bulto_kg) / consumo) : s && consumo > 0 ? 0 : null
    return { lote: l, s, consumo, diasAlcanza }
  })

  // ── Alertas de la finca ──
  // Cada aviso sale solo a los roles que trabajan en esa sección
  const alertas: AlertaBandeja[] = [
    ...(!p.ve('alimento') ? [] : bodega).filter(b => b.diasAlcanza != null && b.diasAlcanza <= 7).map(b => ({
      id: `bodega-${b.lote.id}`, nivel: (b.diasAlcanza! <= 3 ? 'urgente' : 'revisar') as AlertaBandeja['nivel'],
      texto: `${b.lote.nombre}: el alimento en bodega alcanza para ${b.diasAlcanza} día${b.diasAlcanza === 1 ? '' : 's'}`,
      accion: { texto: 'Ver alimento', href: '/alimento' },
    })),
    ...(!p.verProduccion ? [] : bodega).filter(b => !b.s).map(b => ({
      id: `sin-alim-${b.lote.id}`, nivel: 'revisar' as const, texto: `${b.lote.nombre}: sin alimento registrado`,
      accion: { texto: 'Registrar', href: `/aves-ponedoras?lote=${b.lote.id}` },
    })),
    ...(!p.verProduccion ? [] : d.aves).filter(l => !d.dias.some(x => x.lote === l.id && x.fecha === hoy)).map(l => ({
      id: `hoy-${l.id}`, nivel: 'info' as const, texto: `${l.nombre}: falta registrar el día de hoy`,
      accion: { texto: 'Registrar', href: `/aves-ponedoras?lote=${l.id}` },
    })),
    // CB-154: el alimento que se registró sin precio: solo el Administrador y el Dueño lo completan
    ...(!p.configurarFinca || !p.ve('alimento') ? [] : (d.sinPrecio ?? [])).map(a => ({
      id: `precio-${a.id}`, nivel: 'revisar' as const,
      texto: `Completar el precio de ${a.nombre} (${quienYCuando(a)})`,
      accion: { texto: 'Poner el precio', href: `/alimento?precio=${a.id}` },
    })),
    ...(p.ve('inventario') && d.inventario.bajos > 0 ? [{
      id: 'inventario', nivel: 'revisar' as const, texto: `${d.inventario.bajos} producto${d.inventario.bajos === 1 ? '' : 's'} del inventario bajo el mínimo`,
      accion: { texto: 'Ver inventario', href: '/inventario' },
    }] : []),
  ]

  // ── La entrada: una frase, un botón y las cifras grandes ──
  const sinRegistrar = d.aves.filter(l => l.estado === 'activo' && !d.dias.some(x => x.lote === l.id && x.fecha === hoy))
  const kgHoy = delDia(hoy).reduce((s, x) => s + x.alimentoKg, 0)
  const frase = lugares === 0 ? `Registra tus ${lugarPlural} para empezar.`
    : !p.verProduccion ? 'Así va la finca.'
    : hayAves && sinRegistrar.length > 0 ? `Falta registrar el día de ${sinRegistrar.length} ${sinRegistrar.length === 1 ? 'galpón' : 'galpones'}.`
    : hayAves && activos > 0 ? 'El día de hoy ya está registrado.' : 'Así va la finca hoy.'
  const boton = !p.verProduccion ? null
    : hayAves ? (sinRegistrar.length > 0 ? { texto: 'Registrar el día', href: `/aves-ponedoras?lote=${sinRegistrar[0].id}` } : { texto: 'Ver galpones', href: '/aves-ponedoras' })
    : naves ? { texto: 'Ver naves', href: '/cerdos' } : null
  const cifras: CifraEntrada[] = [
    ...(!p.verProduccion ? [] : hayAves ? [
      { titulo: 'Huevos hoy', icono: 'huevo' as const, valor: huevosHoy > 0 ? huevosHoy.toLocaleString('es-CO') : '—', nota: huevosAyer > 0 ? `ayer: ${huevosAyer.toLocaleString('es-CO')}` : `${conAvesHoy.length} de ${activos} ${activos === 1 ? 'galpón registrado' : 'galpones registrados'}` },
      { titulo: 'Postura', icono: 'tendencia' as const, valor: posturaHoy != null ? `${n1(posturaHoy)} %` : '—', nota: metaPostura != null ? `meta ${n1(metaPostura)} %` : posturaHoy == null ? 'sin registros de hoy' : undefined },
    ] : [
      { titulo: 'Alimento hoy', icono: 'alimento' as const, valor: `${n1(kgHoy)} kg`, nota: 'kilos registrados' },
      { titulo: 'Muertes en 7 días', icono: 'alerta' as const, valor: muertes7.toLocaleString('es-CO'), nota: muertes7Ant > 0 ? `semana anterior: ${muertes7Ant}` : undefined },
    ]),
    ...(!p.verProduccion ? [] : [{
      titulo: hayAves ? 'Aves' : 'Animales', icono: (hayAves ? 'gallina' : 'cerdo') as NombreIcono, valor: animales.toLocaleString('es-CO'),
      nota: `${ocupadas.size} de ${lugares} ${lugarPlural}${hayAves && muertes7 > 0 ? ` · ${muertes7} muertes en 7 días` : ''}`,
    }]),
    ...(!p.verDinero ? [] : [{
      titulo: 'Utilidad del mes', icono: 'dinero' as const, valor: pesosCompacto(mesActual), mal: mesActual < 0, href: '/finanzas',
      nota: utilidadMes[4] !== 0 ? (mesActual >= utilidadMes[4] ? 'mejor que el mes pasado' : 'menor que el mes pasado') : undefined,
    }]),
  ]

  const valoresCalendario = new Map<string, number>()
  for (const x of d.dias) valoresCalendario.set(x.fecha, (valoresCalendario.get(x.fecha) ?? 0) + (hayAves ? x.huevos : x.alimentoKg) + (hayAves ? 0 : 0))
  const guia = [
    { t: 'Crea tu finca', hecho: fincas.length > 0 },
    { t: `Registra tus ${lugarPlural}`, hecho: lugares > 0 },
    { t: 'Registra tus animales', hecho: animales > 0 },
    { t: 'Agrega inventario', hecho: d.inventario.total > 0 },
    { t: 'Registra la producción del día', hecho: d.dias.length > 0 },
  ]
  const pasosHechos = guia.filter(g => g.hecho).length
  // El radar solo se dibuja si algún galpón tiene guía de su línea y fecha de nacimiento
  const conRadar = d.aves.some(l => l.referencia_id && l.fecha_nacimiento)
  // En celular a lo ancho: plegados de a dos no se leen
  const anchoPequeno = conRadar ? 'col-span-12 sm:col-span-6 xl:col-span-3' : hayAves ? ANCHO.mitad : ANCHO.tercio

  return (
    <>
      <EntradaResumen nombre={nombre} lugar={[finca.nombre, finca.municipio].filter(Boolean).join(' · ')}
        frase={frase} boton={boton} onEditarFinca={p.configurarFinca ? onEditarFinca : undefined} cifras={cifras} alertas={alertas} pestanas={pestanas} avisos={avisos} />

      <div className="my-8"><Atajos especies={especies} /></div>

      <Cuadricula>
        <>{p.verProduccion && (
<Widget plegable resumen="Los últimos 30 días" className={ANCHO.dosTercios} titulo={hayAves ? 'Huevos por día' : 'Alimento por día'} icono="grafica" accion={<AccionWidget href="/reportes">Reportes</AccionWidget>}>
          <CurvaArea id="inicio-30" nombre={hayAves ? 'Huevos' : 'Alimento'} datos={hayAves ? serieHuevos : serieAlimento}
            formato={hayAves ? undefined : v => `${n1(v)} kg`} barras={!hayAves} alto={240} />
          <p className="mt-1 text-[0.6875rem] text-gray-400">Últimos 30 días, toda la finca</p>
        </Widget>
)}</>

        <>{p.verDinero && (
<Widget plegable resumen={`Utilidad ${pesosCompacto(utilidad)}`} className={ANCHO.tercio} titulo="Dinero" icono="recibo">
          <div className="mb-4 inline-flex flex-wrap rounded-full bg-gray-100 p-0.5">
            {PERIODOS.map(p => (
              <button key={p.id} onClick={() => setPeriodo(p.id)}
                className={cn('h-6 rounded-full px-2.5 text-[0.6875rem] font-medium', periodo === p.id ? 'bg-white text-green-800 shadow-sm' : 'text-gray-500 hover:text-gray-800')}>{p.t}</button>
            ))}
          </div>
          <Cifra etiqueta="Utilidad" grande valor={<span className={utilidad < 0 ? 'text-red-600' : undefined}>{pesosCompacto(utilidad)}</span>}
            nota={ingresos > 0 ? `margen ${n1((utilidad / ingresos) * 100)} %` : 'sin ingresos en el período'} />
          <div className="mt-4 space-y-3">
            <BarraMeta etiqueta="Ingresos" valor={pesosCompacto(ingresos)} pct={Math.max(ingresos, costos) > 0 ? (ingresos / Math.max(ingresos, costos)) * 100 : null} />
            <BarraMeta etiqueta="Costos" valor={pesosCompacto(costos)} pct={Math.max(ingresos, costos) > 0 ? (costos / Math.max(ingresos, costos)) * 100 : null} estado={costos > ingresos ? 'mal' : 'suave'} />
          </div>
          {especies.length > 1 && (
            <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3">
              {especies.map(e => {
                const m = movs.filter(x => x.especie === e)
                const u = m.reduce((s, x) => s + x.ingreso - x.costo, 0)
                return (
                  <p key={e} className="flex justify-between text-xs">
                    <span className="text-gray-500">{nombreSeccion(e, especies)}</span>
                    <span className={cn('font-semibold tabular-nums', u < 0 ? 'text-red-600' : 'text-gray-900')}>{pesosCompacto(u)}</span>
                  </p>
                )
              })}
            </div>
          )}
        </Widget>
)}</>

        <>{p.verProduccion && (
<Widget plegable resumen={`${ocupadas.size} de ${lugares} ${femenino ? 'ocupadas' : 'ocupados'}`} className={hayAves ? ANCHO.dosTercios : ANCHO.todo} titulo={`Tus ${lugarPlural}`} icono={hayAves ? 'gallina' : 'cerdo'} accion={p.configurarFinca ? <AccionWidget onClick={onEditarFinca}>Configurar</AccionWidget> : undefined}>
          {lugares === 0 && d.aves.length + d.cerdos.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">La finca no tiene {lugarPlural}. <button onClick={onEditarFinca} className="font-medium text-green-700 hover:underline">Registrarlos</button></p>
          ) : naves ? (
            <NavesResumen tarjetas={naves.tarjetas} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-2.5">
              {d.instalaciones.filter(i => i.especie === (hayAves ? 'aves_ponedoras' : especies[0])).map(g => {
                const l = d.aves.find(x => x.instalacion_id === g.id)
                const c = d.cerdos.find(x => x.instalacion_id === g.id)
                const area = Number(g.area_m2 ?? 0)
                if (l) {
                  const h = delDia(hoy).find(x => x.lote === l.id)
                  const post = h && h.aves ? (h.huevos / h.aves) * 100 : null
                  const sem = semanaDelLote(l, hoy)
                  return (
                    <Link key={g.id} href={`/aves-ponedoras?lote=${l.id}`} className="flex items-center gap-3 rounded-xl bg-gray-50/80 p-3 ring-1 ring-black/5 transition-colors hover:bg-green-50/60">
                      <Anillo pct={l.estado === 'activo' ? post : null} centro={l.estado === 'activo' ? (post != null ? `${Math.round(post)}%` : '—') : `S${sem?.semana ?? '—'}`} tamano={52} grosor={6} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-gray-800">{g.nombre}</span>
                        <span className="block truncate text-[0.6875rem] text-gray-500">{l.aves_actuales.toLocaleString('es-CO')} aves · {l.estado === 'activo' ? 'postura' : 'levante'}</span>
                        <span className="block truncate text-[0.6875rem] text-gray-400">{sem ? `Semana ${sem.semana} de ${sem.etapa}` : ''}{area > 0 ? ` · ${n1(l.aves_actuales / area)}/m²` : ''}</span>
                      </span>
                    </Link>
                  )
                }
                if (c) {
                  return (
                    <Link key={g.id} href={`/cerdos?lote=${c.id}`} className="flex items-center gap-3 rounded-xl bg-gray-50/80 p-3 ring-1 ring-black/5 transition-colors hover:bg-green-50/60">
                      <Anillo pct={c.numero_animales > 0 ? (c.animales_actuales / c.numero_animales) * 100 : null} centro={c.animales_actuales.toLocaleString('es-CO')} tamano={52} grosor={6} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-gray-800">{g.nombre}</span>
                        <span className="block truncate text-[0.6875rem] text-gray-500">{usoCorralLabel(g.uso) ?? 'Corral'} · {c.sistema === 'cria' ? 'hembras' : 'cerdos'}</span>
                        <span className="block truncate text-[0.6875rem] text-gray-400">{c.nombre}</span>
                      </span>
                    </Link>
                  )
                }
                const hasta = d.vacioSanitario[g.id]
                return (
                  <Link key={g.id} href={hayAves ? '/aves-ponedoras' : '/cerdos'}
                    className={cn('flex items-center gap-3 rounded-xl border border-dashed p-3 transition-colors', hasta ? 'border-amber-300 bg-amber-50/50' : 'border-gray-300 hover:border-green-500')}>
                    <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400"><Ic n={hasta ? 'desinfeccion' : 'mas'} className="size-5" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-gray-700">{g.nombre}</span>
                      <span className={cn('block truncate text-[0.6875rem]', hasta ? 'text-amber-700' : 'text-green-700')}>
                        {hasta ? `Limpieza hasta ${etiquetaDia(hasta)}` : 'Vacío · agregar animales'}
                      </span>
                    </span>
                  </Link>
                )
              })}
              {/* Lotes que no quedaron en un galpón o corral, para no perderlos */}
              {[...d.aves.filter(l => !l.instalacion_id), ...d.cerdos.filter(l => !l.instalacion_id)].map(l => (
                <Link key={l.id} href={'aves_actuales' in l ? `/aves-ponedoras?lote=${l.id}` : `/cerdos?lote=${l.id}`}
                  className="flex items-center gap-3 rounded-xl bg-gray-50/80 p-3 ring-1 ring-black/5 hover:bg-green-50/60">
                  <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700"><Ic n={'aves_actuales' in l ? 'gallina' : 'cerdo'} className="size-5" /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-gray-800">{l.nombre}</span>
                    <span className="block truncate text-[0.6875rem] text-gray-500">{('aves_actuales' in l ? l.aves_actuales : l.animales_actuales).toLocaleString('es-CO')} animales · sin {hayAves ? 'galpón' : 'corral'}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Widget>
)}</>

        {hayAves && (
          <>{p.ve('alimento') && (
<Widget plegable resumen={bodega.some(b => b.diasAlcanza != null && b.diasAlcanza <= 7) ? 'Hay alimento por acabarse' : 'Para cuántos días alcanza'} className={ANCHO.tercio} titulo="Alimento en bodega" icono="alimento" accion={<AccionWidget href="/alimento">Ver</AccionWidget>} info="Para cuántos días alcanza lo que queda del alimento que come cada galpón">
            {bodega.length === 0 ? <p className="py-6 text-center text-sm text-gray-400">Sin galpones con aves</p> : (
              <div className="space-y-4">
                {bodega.map(b => (
                  <BarraMeta key={b.lote.id}
                    etiqueta={<><span className="font-medium text-gray-700">{b.lote.nombre}</span>{b.s ? ` · ${b.s.nombre}` : ''}</>}
                    valor={b.s ? (b.diasAlcanza != null ? `${b.diasAlcanza} día${b.diasAlcanza === 1 ? '' : 's'}` : 'sin consumo') : 'sin alimento'}
                    pct={b.diasAlcanza != null ? Math.min(100, (b.diasAlcanza / 30) * 100) : null}
                    estado={b.diasAlcanza == null ? 'vacio' : b.diasAlcanza <= 3 ? 'mal' : b.diasAlcanza <= 7 ? 'revisar' : 'bien'}
                    nota={b.s && b.consumo > 0 ? `${n1(b.consumo)} kg al día · quedan ${n1(Math.max(0, b.s.bultos_disponibles))} bultos` : undefined} />
                ))}
              </div>
            )}
          </Widget>
)}</>
        )}

        {conRadar && p.verProduccion && (
          <PlegableMovil className={`${ANCHO.mitad} [&>*]:h-full`} titulo="Galpones frente a su guía" icono="grafica" resumen="Comparación de los galpones"><RadarGalpones fincaId={finca.id} /></PlegableMovil>
        )}
        {p.verProduccion && especies.includes('cerdos') && <PanelCerdos fincaId={finca.id} verDinero={p.verDinero} />}
        {p.verProduccion && especies.includes('cerdos') && <CierreSemanalCerdos fincaId={finca.id} hoy={hoy} />}
        {p.verProduccion && especies.includes('cerdos') && <MetasCerdosFrenteReal fincaId={finca.id} />}
        {hayAves && p.verProduccion && (
          <CierreSemanal fincaId={finca.id} lotes={d.aves.filter(l => l.estado === 'activo')} dias={d.dias} hoy={hoy} umbralRotos={leerConfigAves(finca.config_aves).umbralRotosPct} />
        )}

        <>{p.verProduccion && (
<Widget plegable className={anchoPequeno} titulo="Registros del mes" icono="calendario" info={hayAves ? 'Días pintados según los huevos de la finca' : 'Días pintados según el alimento registrado'}>
          <CalendarioMes valores={valoresCalendario} formato={v => hayAves ? `${v.toLocaleString('es-CO')} huevos` : `${n1(v)} kg`} />
        </Widget>
)}</>

        <>{p.ve('inventario') && (
<Widget plegable resumen={`${d.inventario.total} productos · ${d.inventario.bajos} bajo el mínimo`} className={anchoPequeno} titulo="Inventario y fincas" icono="caja" accion={<AccionWidget href="/inventario">Inventario</AccionWidget>}>
          <div className="grid grid-cols-2 gap-3">
            <Cifra etiqueta="Productos" valor={d.inventario.total.toLocaleString('es-CO')} grande />
            <Cifra etiqueta="Bajo el mínimo" valor={<span className={d.inventario.bajos > 0 ? 'text-red-600' : undefined}>{d.inventario.bajos}</span>} grande />
          </div>
          <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3">
            <p className="text-[0.6875rem] font-semibold tracking-wide text-gray-400 uppercase">Tus fincas</p>
            {fincas.map(f => (
              <div key={f.id} className="flex items-center justify-between gap-2 text-xs">
                <span className={cn('truncate', f.id === finca.id ? 'font-semibold text-green-800' : 'text-gray-600')}>{f.nombre}</span>
                {p.configurarFinca && <button onClick={() => onEditarOtra(f)} className="shrink-0 text-gray-400 hover:text-gray-700"><Ic n="ajustes" /></button>}
              </div>
            ))}
          </div>
        </Widget>
)}</>

        {/* En ponedoras la guía es el registro por pasos de arriba (RegistroGuiado, CB-62) */}
        {!hayAves && pasosHechos < guia.length && (
          <>{p.configurarFinca && (
<Widget plegable resumen={`${pasosHechos} de ${guia.length} pasos`} className={ANCHO.tercio} titulo="Guía de inicio" icono="diario">
            <BarraMeta etiqueta={`${pasosHechos} de ${guia.length} pasos`} valor={`${Math.round((pasosHechos / guia.length) * 100)} %`} pct={(pasosHechos / guia.length) * 100} />
            <ol className="mt-3 flex flex-wrap gap-2">
              {guia.map((g, i) => (
                <li key={g.t} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs', g.hecho ? 'bg-green-50 text-green-800 line-through decoration-green-800/40' : 'bg-gray-100 text-gray-600')}>
                  <span className={cn('flex size-4 items-center justify-center rounded-full text-[0.625rem] font-bold', g.hecho ? 'bg-green-700 text-white' : 'bg-white text-gray-500')}>{g.hecho ? '✓' : i + 1}</span>
                  {g.t}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-gray-500">¿La finca ya traía producción de antes? <Link href="/arranque" className="font-medium text-green-800 hover:underline">Arranca con los datos viejos</Link>.</p>
          </Widget>
)}</>
        )}
      </Cuadricula>
    </>
  )
}

/**
 * Los datos del resumen de una sola especie, para las fincas que tienen varias:
 * sus lugares, sus lotes, sus registros del día y su dinero. El inventario es
 * de toda la finca y se deja igual.
 */
function datosDeEspecie(d: DatosInicio, especie: EspecieFinca): DatosInicio {
  return {
    ...d,
    instalaciones: d.instalaciones.filter(i => i.especie === especie),
    aves: especie === 'aves_ponedoras' ? d.aves : [],
    cerdos: especie === 'cerdos' ? d.cerdos : [],
    pollos: especie === 'pollo_engorde' ? d.pollos : [],
    dias: d.dias.filter(x => x.especie === especie),
    stock: especie === 'aves_ponedoras' ? d.stock : [],
    dinero: d.dinero.filter(x => x.especie === especie),
    vacioSanitario: especie === 'aves_ponedoras' ? d.vacioSanitario : {},
    cerdasPorUbicacion: especie === 'cerdos' ? d.cerdasPorUbicacion : {},
    sinPrecio: especie === 'aves_ponedoras' ? d.sinPrecio : [],
  }
}

function EsqueletoInicio() {
  return (
    <div className="grid grid-cols-12 gap-4">
      {[...Array(4)].map((_, i) => <Skeleton key={i} className="col-span-12 h-40 rounded-2xl sm:col-span-6 xl:col-span-3" />)}
      <Skeleton className="col-span-12 h-72 rounded-2xl xl:col-span-8" />
      <Skeleton className="col-span-12 h-72 rounded-2xl xl:col-span-4" />
    </div>
  )
}
