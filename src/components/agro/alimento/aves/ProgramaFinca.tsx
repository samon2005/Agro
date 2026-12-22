'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { usePermisos } from '@/components/agro/RolProvider'
import { useFinca } from '@/components/agro/FincaProvider'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Ic } from '@/components/ui/icon'
import { ChevronDownIcon } from 'lucide-react'
import {
  LINEAS_PONEDORAS, cargarLineasReferencia, cargarReferencia, guiaActivaDeLinea, guiaEnUsoDeLinea, guiasDeLinea, lineasDeLaFinca, referenciaParaLinea, semanaDeVida,
  type FilaReferencia, type LineaReferencia,
} from '@/lib/referencias'
import { nombreEtapa, cargarFases, colorDeTipo, type FaseAlimento } from '@/lib/programaAlimento'
import FasesAlimentoReferencia, { EditorFases, aBorrador, cambiaPorDeFase, filasDeFases, type BorradorFase } from '@/components/agro/aves/referencias/FasesAlimentoReferencia'
import { hoyLocal } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

interface Props {
  fincaId: string
  lotes: LoteAves[]
  /** Un galpón cambió de programa: quien muestra los galpones los vuelve a leer */
  onCambio?: () => void
}

const nombrePrograma = (l: LineaReferencia) => (l.finca_id ? l.nombre : `Guía ${l.nombre}`)

const num = (v: number) => Math.round(v).toLocaleString('es-CO')
const rango = (valores: number[]) => {
  if (!valores.length) return null
  const min = num(Math.min(...valores)), max = num(Math.max(...valores))
  return min === max ? min : `${min}–${max}`
}

/** Las filas de la guía que caen en la fase. Las fases por postura (sin semanas) usan la producción, desde la 18 */
function filasDe(f: FaseAlimento, tabla: Map<number, FilaReferencia>) {
  const desde = f.desde_semana ?? (f.categoria === 'postura' ? 18 : null)
  if (desde == null) return []
  return [...tabla.values()].filter(x => x.semana >= desde && x.semana <= (f.hasta_semana ?? 120)).sort((a, b) => a.semana - b.semana)
}

/** g por ave al día que dice la guía en las semanas de la fase */
function consumoDe(f: FaseAlimento, tabla: Map<number, FilaReferencia>): string | null {
  // Los gramos que la finca puso en la fase mandan sobre la tabla
  if (f.consumo_g != null) return `${Number(f.consumo_g).toLocaleString('es-CO')}`
  return rango(filasDe(f, tabla).flatMap(x => [x.consumo_min_g, x.consumo_max_g]).filter(v => v != null).map(Number))
}

/** El peso del ave que marca la guía al terminar la fase */
function pesoDe(f: FaseAlimento, tabla: Map<number, FilaReferencia>): string | null {
  if (f.desde_semana == null) return null
  const ultima = filasDe(f, tabla).filter(x => x.peso_ave_min_g != null).pop()
  return ultima ? rango([Number(ultima.peso_ave_min_g), Number(ultima.peso_ave_max_g ?? ultima.peso_ave_min_g)]) : null
}

const COLUMNAS = 'sm:grid sm:grid-cols-[6.5rem_minmax(0,1fr)_7rem_8rem_9rem] sm:items-center sm:gap-4'

function Dato({ titulo, valor, nota }: { titulo: string; valor: string; nota?: string }) {
  return (
    <div>
      <p className="text-[0.6875rem] text-gray-500 sm:sr-only">{titulo}</p>
      <p className="font-bold tabular-nums text-tinta">{valor}</p>
      {nota && <p className="text-[0.6875rem] leading-tight text-gray-500">{nota}</p>}
    </div>
  )
}

/** Toda la guía, una fila por semana */
function TablaSemanal({ fases, tabla, aqui }: { fases: FaseAlimento[]; tabla: Map<number, FilaReferencia>; aqui: { vida: number }[] }) {
  const filas = [...tabla.values()].sort((a, b) => a.semana - b.semana)
  const celda = (a: number | null, b: number | null, decimales = 0) => {
    if (a == null) return '—'
    const f = (v: number) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: decimales })
    return b == null || f(a) === f(b) ? f(a) : `${f(a)}–${f(b)}`
  }
  return (
    <div className="max-h-[28rem] overflow-auto rounded-2xl border border-gray-100">
      <table className="w-full min-w-[34rem] text-sm tabular-nums">
        <thead className="sticky top-0 bg-green-50 text-xs text-gray-600">
          <tr>{['Semana', 'Alimento', 'g por ave al día', 'Peso del ave (g)', 'Postura (%)', 'Peso del huevo (g)'].map(t => <th key={t} className="px-3 py-2 text-left font-semibold">{t}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map(x => {
            const fase = fases.find(f => f.desde_semana != null && x.semana >= f.desde_semana && x.semana <= (f.hasta_semana ?? 120))
            return (
              <tr key={x.semana} className={cn('border-t border-gray-100', aqui.some(a => a.vida === x.semana) && 'bg-yema-100 font-semibold')}>
                <td className="px-3 py-1.5 font-semibold text-tinta">{x.semana}</td>
                <td className="px-3 py-1.5 text-gray-700">{fase?.nombre ?? 'Según la postura'}</td>
                <td className="px-3 py-1.5">{celda(x.consumo_min_g, x.consumo_max_g)}</td>
                <td className="px-3 py-1.5">{celda(x.peso_ave_min_g, x.peso_ave_max_g)}</td>
                <td className="px-3 py-1.5">{celda(x.postura_min, x.postura_max, 1)}</td>
                <td className="px-3 py-1.5">{celda(x.peso_huevo_min_g, x.peso_huevo_max_g, 1)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** El programa en dos bloques, levante y postura, y la guía semana por semana */
function VistaPrograma({ programaId, tablaId, aqui }: { programaId: string; tablaId: string | null; aqui: { nombre: string; vida: number }[] }) {
  const [datos, setDatos] = useState<{ id: string; fases: FaseAlimento[]; tabla: Map<number, FilaReferencia> } | null>(null)
  const [semanal, setSemanal] = useState(false)
  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    Promise.all([cargarFases(supabase, programaId), tablaId ? cargarReferencia(supabase, tablaId) : Promise.resolve(new Map<number, FilaReferencia>())])
      .then(([fases, tabla]) => { if (vigente) setDatos({ id: programaId, fases, tabla }) })
    return () => { vigente = false }
  }, [programaId, tablaId])

  if (datos?.id !== programaId) return <p className="py-6 text-sm text-gray-400">Cargando el programa…</p>

  const bloques = [
    { titulo: 'Levante', fases: datos.fases.filter(f => f.categoria !== 'postura') },
    { titulo: 'Postura', fases: datos.fases.filter(f => f.categoria === 'postura') },
  ].filter(b => b.fases.length)

  return (
    <div className="space-y-5">
      {datos.fases.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Este programa todavía no tiene fases. Toca <strong>Configurar</strong> para definirlas.</p>}
      {bloques.map(b => (
        <div key={b.titulo}>
          <div className={cn('mb-2 px-4 text-xs font-semibold text-gray-500', COLUMNAS)}>
            <p className="font-heading text-lg font-bold text-tinta sm:col-span-2">{b.titulo}</p>
            <p className="hidden sm:block">g por ave al día</p>
            <p className="hidden sm:block">Peso del ave (g)</p>
            <p className="hidden sm:block">Cambio de alimento</p>
          </div>
          <ul className="space-y-2">
            {b.fases.map(f => {
              const color = colorDeTipo(f.categoria)
              const hoy = f.desde_semana == null ? [] : aqui.filter(g => g.vida >= f.desde_semana! && g.vida <= (f.hasta_semana ?? 999))
              const peso = pesoDe(f, datos.tabla)
              const cambia = cambiaPorDeFase(f)
              const siguiente = datos.fases[datos.fases.indexOf(f) + 1]
              return (
                <li key={f.id} className={cn('relative overflow-hidden rounded-2xl border border-gray-100 py-3 pr-4 pl-5', hoy.length && 'border-green-600 bg-green-50')}>
                  <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1.5', color.barra)} />
                  <div className={cn('flex flex-wrap items-start gap-x-6 gap-y-2', COLUMNAS)}>
                    <p className="leading-tight">
                      <span className="block text-[0.6875rem] text-gray-500">{f.desde_semana == null ? 'Según' : 'Semanas'}</span>
                      <span className="block font-heading text-xl font-bold tabular-nums text-tinta">
                        {f.desde_semana == null ? 'Postura' : f.hasta_semana == null ? `${f.desde_semana}+` : f.hasta_semana === f.desde_semana ? f.desde_semana : `${f.desde_semana}–${f.hasta_semana}`}
                      </span>
                    </p>
                    <div className="min-w-40">
                      <p className="font-semibold leading-tight text-tinta">{f.nombre}</p>
                      {nombreEtapa(f.categoria) !== f.nombre && <p className="text-xs text-gray-500">{nombreEtapa(f.categoria)}</p>}
                    </div>
                    <Dato titulo="g por ave al día" valor={consumoDe(f, datos.tabla) ?? '—'} />
                    <Dato titulo="Peso del ave (g)" valor={peso ?? '—'} nota={peso ? `semana ${f.hasta_semana ?? f.desde_semana}` : undefined} />
                    {f.categoria === 'postura'
                      ? <Dato titulo="Cambio de alimento" valor={cambia !== '—' ? cambia : siguiente ? `Semana ${siguiente.desde_semana}` : 'Hasta el final'} />
                      : <Dato titulo="Cambio de alimento" valor={f.peso_cambio_g != null ? `Al pesar ${num(Number(f.peso_cambio_g))} g` : siguiente?.desde_semana != null ? `Semana ${siguiente.desde_semana}` : '—'} />}
                  </div>
                  {hoy.length > 0 && (
                    <p className="mt-2 text-sm font-semibold text-monte">
                      <Ic n="ubicacion" className="size-3.5" /> Aquí hoy: {hoy.map(g => `${g.nombre} (semana ${g.vida})`).join(', ')}
                    </p>
                  )}
                  {f.notas && <p className="mt-1.5 whitespace-pre-line text-xs text-gray-500">{f.notas}</p>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {datos.tabla.size > 0 && (
        <div className="space-y-2">
          <Button variant="outline" onClick={() => setSemanal(v => !v)} aria-expanded={semanal}>
            <Ic n="calendario" /> {semanal ? 'Ocultar Semana por Semana' : 'Ver Semana por Semana'}
          </Button>
          {semanal && <TablaSemanal fases={datos.fases} tabla={datos.tabla} aqui={aqui} />}
        </div>
      )}
    </div>
  )
}

/** CB-155: elegir, de cada línea, la guía que queda activa. Con una sola guía en la línea, ya viene elegida. */
function ElegirGuias({ lineas, guiasDe, elegidas, onElegir, onGuardar, guardando, textoBoton, puede }: {
  lineas: string[]
  guiasDe: (linea: string) => LineaReferencia[]
  elegidas: Record<string, string>
  onElegir: (linea: string, id: string) => void
  onGuardar: () => void
  guardando: boolean
  textoBoton: string
  puede: boolean
}) {
  return (
    <div className="space-y-4">
      {lineas.map(x => {
        const guias = guiasDe(x)
        return (
          <div key={x} className="space-y-2">
            <p className="font-semibold text-tinta">{x}</p>
            {guias.length === 0 ? <p className="text-sm text-gray-500">Esta línea no tiene guía. Crea la tuya con «Agregar Guía».</p> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {guias.map((g, i) => (
                  <button key={g.id} type="button" disabled={!puede} aria-pressed={elegidas[x] === g.id} onClick={() => onElegir(x, g.id)}
                    className={cn('rounded-2xl border p-3 text-left transition-colors', elegidas[x] === g.id ? 'border-monte bg-green-50' : 'border-gray-200 bg-white hover:border-green-600')}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-tinta">{g.nombre}</span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold', g.finca_id ? 'bg-yema-100 text-tinta' : 'bg-gray-100 text-gray-600')}>{g.finca_id ? 'Propia' : 'Oficial'}</span>
                    </span>
                    {i === 0 && !g.finca_id && <span className="mt-0.5 block text-xs text-gray-500">La guía oficial de la línea: la sugerida.</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
      {puede && <Button onClick={onGuardar} disabled={guardando || lineas.every(x => guiasDe(x).length === 0)}>{textoBoton}</Button>}
    </div>
  )
}

/**
 * El programa de alimentación (CB-155): se arma por pasos. Primero las líneas genéticas de la finca,
 * después la guía activa de cada línea (desde el Banco de Guías) y, al final, el programa: un botón por
 * línea con solo sus guías activas. Quien lo completa puede ser el Dueño, el Administrador o el Zootecnista.
 */
export default function ProgramaFinca({ fincaId, lotes, onCambio }: Props) {
  const supabase = createClient()
  const { manejarLotes: edita } = usePermisos()
  const { fincaActual, refetch } = useFinca()
  const [programas, setProgramas] = useState<LineaReferencia[] | null>(null)
  const [linea, setLinea] = useState('')
  const [elegido, setElegido] = useState('')
  const [asignados, setAsignados] = useState<Record<string, string>>({})
  const [activando, setActivando] = useState(false)
  const [guiaElegida, setGuiaElegida] = useState('')
  const [banco, setBanco] = useState(false)
  const [abiertas, setAbiertas] = useState<Set<string> | null>(null)
  const [agregando, setAgregando] = useState(false)
  const [modo, setModo] = useState<'oficial' | 'cero'>('oficial')
  const [baseId, setBaseId] = useState('')
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [configurando, setConfigurando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [errorNombre, setErrorNombre] = useState('')
  // CB-157: las fases de la oficial, para ajustarlas antes de crear la copia
  const [fasesNuevas, setFasesNuevas] = useState<{ base: string; originales: string; fases: BorradorFase[] } | null>(null)
  const [enFases, setEnFases] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [version, setVersion] = useState(0)
  // Paso 1: las líneas que se van marcando; Paso 2: la guía que se elige de cada línea
  const [lineasPaso, setLineasPaso] = useState<string[]>([])
  const [guiasPaso, setGuiasPaso] = useState<Record<string, string>>({})
  const [quitando, setQuitando] = useState('')

  const activos = lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido')
  const marcadas = fincaActual?.lineas_geneticas ?? []
  const activasFinca = fincaActual?.guias_activas ?? []
  const lineas = lineasDeLaFinca(marcadas, activos.map(l => l.linea_genetica))

  const recargar = useCallback(async () => { setProgramas(await cargarLineasReferencia(createClient(), fincaId)) }, [fincaId])
  useEffect(() => { recargar() }, [recargar])

  if (!programas) return <Card><CardContent className="py-6 text-sm text-gray-400">Cargando programas…</CardContent></Card>

  const deLote = (l: LoteAves) => asignados[l.id] ?? l.referencia_id ?? ''
  const oficiales = programas.filter(p => !p.finca_id)
  const guiaDe = (x: string) => referenciaParaLinea(oficiales, x)
  const enUso = new Set(activos.map(deLote).filter(Boolean))
  // Una guía está activa si la finca la dejó activa en el Banco o si un galpón la usa
  const esActiva = (p: LineaReferencia) => activasFinca.includes(p.id) || enUso.has(p.id)
  const guiasDeLaLinea = (x: string) => guiasDeLinea(programas, x)
  const sinGuiaActiva = lineas.filter(x => guiasDeLaLinea(x).length > 0 && !guiasDeLaLinea(x).some(esActiva))

  // Los pasos: 1) las líneas de la finca; 2) la guía activa de cada línea; 3) el programa
  const sinLineas = marcadas.length === 0 && activos.every(l => !l.linea_genetica)
  const ningunaActiva = !sinLineas && lineas.some(x => guiasDeLaLinea(x).length > 0) && lineas.every(x => !guiasDeLaLinea(x).some(esActiva))

  const lineaActual = linea || lineas[0] || ''
  const pestanas = lineas.includes(lineaActual) || !lineaActual ? lineas : [...lineas, lineaActual]
  const porAgregar = LINEAS_PONEDORAS.filter(x => !lineas.includes(x))
  const galpones = activos.filter(l => l.linea_genetica === lineaActual)
  const oficial = guiaDe(lineaActual)
  // Los programas de esta línea: sus guías y lo que estén usando sus galpones
  const opciones = [...new Set([...guiasDeLaLinea(lineaActual), ...programas.filter(p => galpones.some(g => deLote(g) === p.id))])]
  const aLaVista = opciones.filter(esActiva)
  const visto = opciones.find(p => p.id === elegido) ?? aLaVista[0] ?? null
  const galponesDe = visto ? activos.filter(g => deLote(g) === visto.id) : []
  const norm = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
  const nombresUsados = new Set(programas.flatMap(p => [norm(p.nombre), norm(nombrePrograma(p))]))
  // El banco: todas las guías, separadas por línea genética
  const lineaDe = (p: LineaReferencia) => p.finca_id
    ? LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === p.basada_en) ?? 'Sin línea'
    : LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === p.id) ?? p.nombre
  const guiasDelBanco = programas.filter(p => p.finca_id || LINEAS_PONEDORAS.some(x => guiaDe(x)?.id === p.id))
  const seccionesBanco = [...new Set([...lineas, ...guiasDelBanco.map(lineaDe)])]
    .map(x => ({
      linea: x, propia: lineas.includes(x),
      guias: guiasDelBanco.filter(p => lineaDe(p) === x)
        .sort((a, b) => Number(!!a.finca_id) - Number(!!b.finca_id) || a.nombre.localeCompare(b.nombre)),
    }))
    .filter(sec => sec.guias.length > 0)
    .sort((a, b) => Number(b.propia) - Number(a.propia))
  const seccionAbierta = (sec: { linea: string; propia: boolean }) => (abiertas ?? new Set(lineas)).has(sec.linea)
  const alternarSeccion = (x: string) => setAbiertas(prev => { const n = new Set(prev ?? lineas); if (n.has(x)) n.delete(x); else n.add(x); return n })
  const guiasOficiales = LINEAS_PONEDORAS.map(guiaDe).filter((g): g is LineaReferencia => !!g)
  const ver = (x: string, programa = '') => { setLinea(x); setElegido(programa); setActivando(false) }
  // Los gramos salen de la tabla semanal: la del programa o, si es propio, la de la guía de la línea
  const tablaId = visto ? (visto.finca_id ? visto.basada_en ?? oficial?.id ?? visto.id : visto.id) : null
  const hoy = hoyLocal()
  const aqui = galponesDe.filter(g => g.fecha_nacimiento)
    .map(g => ({ nombre: g.nombre, vida: semanaDeVida(g.fecha_nacimiento!, hoy) ?? 0 }))

  /** Guarda las líneas y/o las guías activas de la finca (la puede hacer el Dueño, el Administrador o el Zootecnista) */
  async function guardarPrograma(nuevasLineas: string[] | null, nuevasActivas: string[] | null): Promise<boolean> {
    setTrabajando(true)
    const { error } = await dbGenerico(supabase).rpc('guardar_programa_finca', { p_finca: fincaId, p_lineas: nuevasLineas, p_activas: nuevasActivas })
    setTrabajando(false)
    if (error) { toast.error('No se pudo guardar: solo el Dueño, el Administrador o el Zootecnista arman el programa'); return false }
    await refetch()
    return true
  }

  /** Las guías activas de la finca tras elegir una por línea (la elegida reemplaza a la anterior de esa línea) */
  const activasCon = (elegidas: Record<string, string>) => {
    const deEsasLineas = new Set(Object.keys(elegidas).flatMap(x => guiasDeLaLinea(x).map(g => g.id)))
    return [...activasFinca.filter(id => !deEsasLineas.has(id)), ...Object.values(elegidas)]
  }
  const sugeridas = (x: string) => guiaActivaDeLinea(programas, activasFinca, activos, x)?.id ?? guiasDeLaLinea(x)[0]?.id ?? ''
  const elegidasPaso = (xs: string[]) => Object.fromEntries(xs.map(x => [x, guiasPaso[x] ?? sugeridas(x)]).filter(([, id]) => id))

  async function guardarLineasPaso() {
    if (lineasPaso.length === 0) { toast.error('Marca al menos una línea'); return }
    if (await guardarPrograma(lineasPaso, null)) toast.success('Líneas guardadas: sigue elegir la guía de cada una')
  }

  async function guardarGuiasPaso(xs: string[]) {
    const elegidas = elegidasPaso(xs)
    if (Object.keys(elegidas).length === 0) { toast.error('Elige una guía'); return }
    if (await guardarPrograma(null, activasCon(elegidas))) {
      // Los galpones de la línea que se registraron sin guía toman la que quedó activa
      const sinGuia = activos.filter(l => l.linea_genetica && elegidas[l.linea_genetica] && !deLote(l))
      if (sinGuia.length > 0) {
        await Promise.all(sinGuia.map(l => supabase.from('lotes_aves').update({ referencia_id: elegidas[l.linea_genetica!] }).eq('id', l.id)))
        setAsignados(prev => ({ ...prev, ...Object.fromEntries(sinGuia.map(l => [l.id, elegidas[l.linea_genetica!]])) }))
        onCambio?.()
      }
      ver(xs[0] ?? lineaActual)
      toast.success('Guía activa guardada')
    }
  }

  function abrirActiva(id?: string) {
    setGuiaElegida(id ?? visto?.id ?? '')
    setMarcados(new Set(galpones.map(g => g.id)))
    setBanco(false)
    setActivando(true)
  }

  async function activar() {
    const guia = programas?.find(p => p.id === guiaElegida)
    if (!guia) { toast.error('Elige la guía que queda activa'); return }
    const lineaGuia = lineaDe(guia) === 'Sin línea' ? lineaActual : lineaDe(guia)
    setTrabajando(true)
    // La finca deja esa guía activa para su línea (aunque no tenga galpones todavía)…
    const deEstaLinea = new Set(guiasDeLaLinea(lineaGuia).map(g => g.id))
    const ok = await dbGenerico(supabase).rpc('guardar_programa_finca', { p_finca: fincaId, p_lineas: null, p_activas: [...activasFinca.filter(id => !deEstaLinea.has(id)), guia.id] })
    // …y, si se marcaron galpones, ellos pasan a usarla
    const { error } = marcados.size > 0 ? await supabase.from('lotes_aves').update({ referencia_id: guia.id }).in('id', [...marcados]) : { error: null }
    setTrabajando(false)
    if (ok.error || error) { toast.error('No se pudo cambiar la guía activa'); return }
    setAsignados(prev => ({ ...prev, ...Object.fromEntries([...marcados].map(id => [id, guia.id])) }))
    await refetch()
    toast.success(marcados.size > 0 ? `Guía activa cambiada en ${marcados.size} galpón${marcados.size === 1 ? '' : 'es'}` : 'Guía activa guardada')
    setActivando(false)
    onCambio?.()
  }

  function abrirAgregar(m: 'oficial' | 'cero', base?: string) {
    setModo(m)
    setBaseId(base ?? oficial?.id ?? guiasOficiales[0]?.id ?? '')
    setNuevoNombre('')
    setErrorNombre('')
    setFasesNuevas(null)
    setEnFases(false)
    setConfigurando(false)
    setBanco(false)
    setAgregando(true)
  }

  function nombreValido() {
    const nombre = nuevoNombre.trim()
    const error = !nombre ? 'Ponle un nombre a la guía'
      : nombresUsados.has(norm(nombre)) ? 'Ya hay una guía con ese nombre: ponle otro'
      : modo === 'oficial' && !baseId ? 'Elige la guía oficial de base' : ''
    setErrorNombre(error)
    return !error
  }

  /** CB-157: con el nombre puesto se abren las fases de la oficial. Nada se guarda todavía */
  async function seguirAFases() {
    if (!nombreValido()) return
    if (fasesNuevas?.base !== baseId) {
      setTrabajando(true)
      const fases = (await cargarFases(supabase, baseId)).map(aBorrador)
      setTrabajando(false)
      if (fases.length === 0) { toast.error('No se pudieron leer las fases de la guía: intenta otra vez'); return }
      setFasesNuevas({ base: baseId, originales: JSON.stringify(fases), fases })
    }
    setEnFases(true)
  }

  async function agregarGuia() {
    if (!nombreValido()) { setEnFases(false); return }
    const nombre = nuevoNombre.trim()
    const cambiadas = modo === 'oficial' && fasesNuevas && JSON.stringify(fasesNuevas.fases) !== fasesNuevas.originales
    const filas = cambiadas ? filasDeFases(fasesNuevas.fases) : null
    if (typeof filas === 'string') { toast.error(filas); return }
    setTrabajando(true)
    let nueva: string | null = null
    if (modo === 'oficial') {
      const { data, error } = await dbGenerico(supabase).rpc('copiar_referencia', { p_linea: baseId, p_finca: fincaId, p_nombre: nombre })
      if (!error && data) nueva = data as string
      if (nueva && filas) {
        const { error: errorFases } = await dbGenerico(supabase).rpc('guardar_fases_alimento', { p_linea: nueva, p_fases: filas })
        // Si las fases no entran, no se deja una guía a medias
        if (errorFases) { await supabase.from('lineas_referencia').delete().eq('id', nueva); nueva = null }
      }
    } else {
      const { data, error } = await supabase.from('lineas_referencia')
        .insert({ finca_id: fincaId, codigo: `finca-${Date.now().toString(36)}`, nombre, especie: 'aves_ponedoras', basada_en: oficial?.id ?? null })
        .select('id').single()
      if (!error && data) nueva = data.id
    }
    setTrabajando(false)
    if (!nueva) { toast.error('No se pudo crear la guía'); return }
    await recargar()
    const base = modo === 'oficial' ? oficiales.find(p => p.id === baseId) : oficial
    const linea = LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === base?.id) ?? lineaActual
    ver(linea, nueva)
    setAgregando(false)
    toast.success(modo === 'oficial' ? `«${nombre}» quedó en el Banco de Guías` : `«${nombre}» quedó en el banco, sin fases todavía`)
  }

  async function borrar() {
    if (!visto?.finca_id) return
    if (activos.some(l => deLote(l) === visto.id)) { toast.error('Está en uso: deja activa otra guía en esos galpones antes de borrarla'); return }
    if (!borrando) { setBorrando(true); return }
    const { error } = await supabase.from('lineas_referencia').delete().eq('id', visto.id)
    setBorrando(false)
    if (error) { toast.error('No se pudo borrar el programa'); return }
    if (activasFinca.includes(visto.id)) await dbGenerico(supabase).rpc('guardar_programa_finca', { p_finca: fincaId, p_lineas: null, p_activas: activasFinca.filter(id => id !== visto.id) })
    setElegido('')
    await recargar()
    await refetch()
  }

  async function cambiarLineas(nombre: string, usa: boolean) {
    const nuevas = usa ? [...lineas, nombre] : lineas.filter(x => x !== nombre)
    if (nuevas.length === 0) { toast.error('La finca necesita al menos una línea'); return }
    // Quitar una línea que tiene un galpón con su guía activa: avisa antes
    const conGalpones = !usa ? activos.filter(l => l.linea_genetica === nombre && deLote(l)) : []
    if (conGalpones.length > 0 && quitando !== nombre) { setQuitando(nombre); return }
    setQuitando('')
    if (await guardarPrograma(nuevas, null) && linea === nombre) setLinea('')
  }

  async function agregarLinea(nombre: string) {
    if (await guardarPrograma([...lineas, nombre], null)) { ver(nombre); toast.success(`${nombre} quedó en las líneas de la finca`) }
  }

  const paso = sinLineas ? 1 : ningunaActiva ? 2 : 3

  // Primera vez: solo el paso que toca
  if (paso < 3) {
    return (
      <section className="superficie space-y-5 rounded-3xl p-5 md:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
          {[1, 2, 3].map(n => (
            <span key={n} className={cn('flex size-6 items-center justify-center rounded-full', n === paso ? 'bg-green-700 text-white' : n < paso ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500')}>{n}</span>
          ))}
          <span>Paso {paso} de 3</span>
        </div>
        {paso === 1 ? (
          <>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">¿Qué líneas genéticas maneja tu finca?</h2>
              <p className="text-sm text-gray-500">Marca las líneas de tus gallinas. Aquí solo saldrán las guías de esas líneas. Después puedes quitar o agregar líneas con «Configurar».</p>
            </div>
            {edita ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {LINEAS_PONEDORAS.map(x => (
                    <button key={x} type="button" aria-pressed={lineasPaso.includes(x)} onClick={() => setLineasPaso(prev => prev.includes(x) ? prev.filter(y => y !== x) : [...prev, x])}
                      className={cn('rounded-2xl border px-5 py-3 text-lg font-semibold transition-colors', lineasPaso.includes(x) ? 'border-green-700 bg-green-700 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-green-600')}>
                      {lineasPaso.includes(x) ? '✓ ' : ''}{x}
                    </button>
                  ))}
                </div>
                <Button onClick={guardarLineasPaso} disabled={trabajando || lineasPaso.length === 0}>Guardar y seguir</Button>
              </>
            ) : <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Todavía no se han elegido las líneas de la finca. Avisa al Administrador o al Zootecnista.</p>}
          </>
        ) : (
          <>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Deja activa la guía de cada línea</h2>
              <p className="text-sm text-gray-500">La guía activa es la que usa la app para sugerir el consumo y el alimento. Ya viene la guía oficial de cada línea: cámbiala si prefieres una propia. También lo puedes hacer desde el Banco de Guías con «Dejar Activa».</p>
            </div>
            <ElegirGuias lineas={lineas} guiasDe={guiasDeLaLinea} elegidas={elegidasPaso(lineas)} puede={edita}
              onElegir={(x, id) => setGuiasPaso(prev => ({ ...prev, [x]: id }))} onGuardar={() => guardarGuiasPaso(lineas)} guardando={trabajando} textoBoton="Dejar Activas y ver el programa" />
            <Button variant="outline" size="sm" onClick={() => setBanco(true)}><Ic n="diario" /> Banco de Guías</Button>
            {!edita && <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Todavía no se ha dejado activa ninguna guía. Avisa al Administrador o al Zootecnista.</p>}
            {BancoYAgregar()}
          </>
        )}
      </section>
    )
  }

  return (
    <div className="space-y-4">
      {/* Línea genética: solo las de la finca */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="flex flex-wrap gap-2">
      <div className="contents" role="tablist">
        {pestanas.map(x => (
          <button key={x} role="tab" aria-selected={x === lineaActual} onClick={() => ver(x)}
            className={cn('rounded-2xl border px-5 py-3 text-left transition-colors', x === lineaActual ? 'border-green-700 bg-green-700 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-green-600')}>
            <span className="block text-lg font-semibold leading-tight">{x}</span>
            <span className={cn('block text-xs', x === lineaActual ? 'text-green-100' : 'text-gray-400')}>
              {(n => `${n} ${n === 1 ? 'galpón' : 'galpones'}`)(activos.filter(l => l.linea_genetica === x).length)}
            </span>
          </button>
        ))}
      </div>
        {/* CB-157: el «+» agrega una línea a la fila */}
        {edita && porAgregar.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Agregar línea" title="Agregar línea" disabled={trabajando}
              className="flex min-w-24 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-3 text-gray-500 transition-colors hover:border-green-600 hover:text-monte">
              <Ic n="mas" className="size-6" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-52">
              {porAgregar.map(x => <DropdownMenuItem key={x} className="py-2 text-sm" onClick={() => agregarLinea(x)}>{x}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
        {/* CB-158: arriba a la derecha, a la altura de las líneas; en celular, en su propia fila */}
        <div className="flex shrink-0 flex-wrap gap-2 md:justify-end">
          <Button size="sm" variant="outline" onClick={() => setBanco(true)}><Ic n="diario" /> Banco de Guías</Button>
          {edita && <Button size="sm" variant="outline" onClick={() => abrirAgregar('oficial')}><Ic n="mas" /> Agregar Guía</Button>}
          {edita && <Button size="sm" variant="outline" onClick={() => { setConfigurando(true); setBorrando(false); setQuitando('') }}><Ic n="ajustes" /> Configurar</Button>}
        </div>
      </div>

      <section className="superficie space-y-4 rounded-3xl p-5 md:p-6">
          <div>
            <div>
              <p className="text-xl font-semibold text-gray-900">{visto ? nombrePrograma(visto) : 'Sin guía activa para esta línea'}</p>
              <p className="text-sm text-gray-500">
                {visto && enUso.has(visto.id)
                  ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>{galponesDe.map(g => g.nombre).join(', ')}</>
                  : visto && esActiva(visto) ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">Activa</span>Ningún galpón la usa todavía.</>
                    : visto ? 'Solo de consulta: no está activa.' : 'Déjala activa desde el Banco de Guías.'}
              </p>
            </div>
          </div>

          {/* Una línea de la finca que todavía no tiene su guía activa */}
          {sinGuiaActiva.includes(lineaActual) && !visto && (
            <div className="space-y-3 rounded-2xl border border-dashed border-gray-300 p-4">
              <p className="text-sm font-semibold text-gray-700">Deja activa la guía de {lineaActual}</p>
              <ElegirGuias lineas={[lineaActual]} guiasDe={guiasDeLaLinea} elegidas={elegidasPaso([lineaActual])} puede={edita}
                onElegir={(x, id) => setGuiasPaso(prev => ({ ...prev, [x]: id }))} onGuardar={() => guardarGuiasPaso([lineaActual])} guardando={trabajando} textoBoton="Dejar Activa" />
            </div>
          )}
          {!visto && !sinGuiaActiva.includes(lineaActual) && guiasDeLaLinea(lineaActual).length === 0 && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Esta línea no tiene guía oficial: crea la tuya con <strong>Agregar Guía</strong>.</p>
          )}

          {aLaVista.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {aLaVista.map(p => (
                <button key={p.id} onClick={() => setElegido(p.id)} aria-pressed={p.id === visto?.id}
                  className={cn('rounded-full px-3 py-1.5 text-sm', p.id === visto?.id ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>
                  {nombrePrograma(p)}{enUso.has(p.id) ? ' · en uso' : ''}
                </button>
              ))}
            </div>
          )}

          {visto?.fuente && (
            <p className="text-xs text-gray-500">
              Fuente: {visto.fuente}.{' '}
              {visto.url && <a href={visto.url} target="_blank" rel="noreferrer" className="font-semibold text-monte underline">Abrir la Guía Oficial</a>}
            </p>
          )}

          {visto && <VistaPrograma key={`${visto.id}-${version}`} programaId={visto.id} tablaId={tablaId} aqui={aqui} />}
      </section>

      {BancoYAgregar()}

      <Dialog open={configurando} onOpenChange={v => { setConfigurando(v); if (!v) setVersion(x => x + 1) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Configurar · {lineaActual}</DialogTitle></DialogHeader>

          <section className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">1. Líneas genéticas de la finca</p>
            <div className="flex flex-wrap gap-2">
              {LINEAS_PONEDORAS.map(x => (
                <button key={x} onClick={() => cambiarLineas(x, !lineas.includes(x))} aria-pressed={lineas.includes(x)} disabled={trabajando}
                  className={cn('rounded-full border px-3 py-1.5 text-sm', lineas.includes(x) ? 'border-green-700 bg-green-50 font-medium text-green-900' : 'border-gray-200 text-gray-500')}>
                  {lineas.includes(x) ? '✓ ' : ''}{x}
                </button>
              ))}
            </div>
            {quitando && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                «{quitando}» tiene galpones con su guía activa. Si la quitas, deja de salir aquí (los galpones siguen con su guía). Toca «{quitando}» otra vez para quitarla.
              </p>
            )}
          </section>

          <section className="space-y-2 border-t pt-3">
            <p className="text-sm font-semibold text-gray-700">2. Fases de {visto ? nombrePrograma(visto) : 'el programa'}</p>
            {visto?.finca_id ? (
              <>
                <FasesAlimentoReferencia key={visto.id} lineaId={visto.id} editable />
                <Button size="sm" variant="ghost" className={borrando ? 'bg-red-600 text-white hover:bg-red-700' : 'text-red-600'} onClick={borrar}>
                  {borrando ? '¿Borrar este programa?' : <><Ic n="borrar" /> Borrar este programa</>}
                </Button>
              </>
            ) : visto ? (
              <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                <p>La guía oficial no se edita ni se borra. Duplícala con tu nombre para ajustar las fases: la copia queda en el Banco de Guías.</p>
                <Button size="sm" className="mt-2" onClick={() => abrirAgregar('oficial', visto.id)}>Duplicar esta Guía con mi nombre</Button>
              </div>
            ) : <p className="text-sm text-gray-500">Esta línea no tiene guía activa: déjala activa desde el Banco de Guías o crea la tuya con Agregar Guía.</p>}
          </section>

        </DialogContent>
      </Dialog>
    </div>
  )

  /** El Banco de Guías (por línea), Dejar Activa y Agregar Guía: salen en los pasos y en el programa */
  function BancoYAgregar() {
    return (
      <>
        <Dialog open={activando} onOpenChange={setActivando}>
          <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
            <DialogHeader><DialogTitle>Dejar Activa · {lineaActual}</DialogTitle></DialogHeader>
            <p className="text-sm text-gray-500">La guía activa es la que usa la app para sugerir el consumo y el alimento. Siempre hay una por línea: al elegir otra, la anterior deja de estar activa.</p>
            <div className="space-y-2">
              {opciones.map(p => (
                <label key={p.id} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm', guiaElegida === p.id && 'border-green-600 bg-green-50')}>
                  <input type="radio" name="guia-activa" className="size-4" checked={guiaElegida === p.id} onChange={() => setGuiaElegida(p.id)} />
                  <span className="font-medium">{nombrePrograma(p)}</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{p.finca_id ? 'Propia' : 'Oficial'}</span>
                  {esActiva(p) && <span className="ml-auto rounded-full bg-green-600 px-2 py-0.5 text-xs font-semibold text-white">{enUso.has(p.id) ? 'En uso' : 'Activa'}</span>}
                </label>
              ))}
            </div>
            <p className="pt-1 text-sm font-semibold text-gray-700">¿En qué galpones?</p>
            <div className="space-y-2">
              {galpones.length === 0 ? <p className="text-sm text-gray-400">No hay galpones con aves de esta línea: la guía queda activa para la finca y la usará el próximo lote.</p> : galpones.map(l => (
                <label key={l.id} className="flex items-center gap-3 rounded-xl border p-3 text-sm">
                  <input type="checkbox" className="size-4" checked={marcados.has(l.id)}
                    onChange={e => setMarcados(prev => { const n = new Set(prev); if (e.target.checked) n.add(l.id); else n.delete(l.id); return n })} />
                  <span className="font-medium">{l.nombre}</span>
                  <span className="text-gray-500">{l.linea_genetica ?? 'sin línea'}</span>
                </label>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setActivando(false)}>Cancelar</Button>
              <Button onClick={activar} disabled={trabajando}>Dejar Activa</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={banco} onOpenChange={setBanco}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader><DialogTitle>Banco de Guías</DialogTitle></DialogHeader>
            <div className="space-y-3">
              {seccionesBanco.map(sec => {
                // CB-159: cada línea tiene una sola guía activa, en verde
                const activaId = guiaEnUsoDeLinea(programas ?? [], activasFinca, activos.map(l => ({ ...l, referencia_id: deLote(l) || null })), sec.linea)?.id
                return (
                <section key={sec.linea} className="rounded-2xl border border-gray-100">
                  <button type="button" onClick={() => alternarSeccion(sec.linea)} aria-expanded={seccionAbierta(sec)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                    <span>
                      <span className="block font-semibold text-tinta">{sec.linea}</span>
                      <span className="block text-xs text-gray-500">{sec.guias.length} {sec.guias.length === 1 ? 'guía' : 'guías'}{sec.propia ? '' : ' · línea que la finca no eligió'}</span>
                    </span>
                    <ChevronDownIcon className={cn('size-4 shrink-0 text-gray-500 transition-transform', seccionAbierta(sec) && 'rotate-180')} />
                  </button>
                  {seccionAbierta(sec) && (
                    <ul className="space-y-2 px-3 pb-3">
                      {sec.guias.map(p => (
                        <li key={p.id} className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-3', p.id === activaId ? 'border-green-700 bg-green-100' : 'border-gray-100')}>
                          <div className="min-w-40 flex-1">
                            <p className="font-semibold leading-tight text-tinta">{p.finca_id ? p.nombre : `Guía ${p.nombre}`}</p>
                          </div>
                          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', p.finca_id ? 'bg-yema-100 text-tinta' : 'bg-gray-100 text-gray-600')}>{p.finca_id ? 'Propia' : 'Oficial'}</span>
                          {p.id === activaId ? <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>
                            : enUso.has(p.id) && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">{(n => `En ${n} ${n === 1 ? 'galpón' : 'galpones'}`)(activos.filter(l => deLote(l) === p.id).length)}</span>}
                          <div className="flex gap-1.5">
                            <Button size="sm" variant="outline" className="h-7 w-24 px-0 text-xs" onClick={() => { ver(sec.linea === 'Sin línea' ? lineaActual : sec.linea, p.id); setBanco(false) }}>Ver</Button>
                            {edita && p.id !== activaId && (
                              <Button size="sm" className="h-7 w-24 px-0 text-xs" onClick={() => { ver(sec.linea === 'Sin línea' ? lineaActual : sec.linea, p.id); abrirActiva(p.id) }}>Dejar Activa</Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                )
              })}
            </div>
            {edita && <Button variant="outline" onClick={() => abrirAgregar('oficial')}><Ic n="mas" /> Agregar Guía</Button>}
          </DialogContent>
        </Dialog>

        <Dialog open={agregando} onOpenChange={setAgregando}>
          <DialogContent className={cn('max-h-[90vh] overflow-y-auto', enFases ? 'sm:max-w-3xl' : 'max-w-md')}>
            <DialogHeader><DialogTitle>{enFases ? `Fases de «${nuevoNombre.trim()}»` : 'Agregar Guía'}</DialogTitle></DialogHeader>
            {enFases && fasesNuevas ? (
              <>
                <p className="text-sm text-gray-500">Parte de la Guía {guiasOficiales.find(g => g.id === baseId)?.nombre}. La oficial no cambia.</p>
                <EditorFases fases={fasesNuevas.fases} onCambiar={fases => setFasesNuevas({ ...fasesNuevas, fases })} />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEnFases(false)}>Atrás</Button>
                  <Button onClick={agregarGuia} disabled={trabajando}>{trabajando ? 'Guardando…' : 'Guardar Guía'}</Button>
                </DialogFooter>
              </>
            ) : (<>
            <p className="text-sm font-semibold text-gray-700">¿En base a una guía oficial o desde cero?</p>
            <div className="grid grid-cols-2 gap-2">
              {([['oficial', 'En base a una guía oficial', 'Ajustas sus fases antes de guardar'], ['cero', 'Desde cero', 'Empieza sin fases']] as const).map(([m, t, d]) => (
                <button key={m} type="button" aria-pressed={modo === m} onClick={() => { setModo(m); setErrorNombre('') }}
                  className={cn('rounded-2xl border p-3 text-left', modo === m ? 'border-green-700 bg-green-50' : 'border-gray-200 hover:border-green-600')}>
                  <span className="block text-sm font-semibold text-tinta">{t}</span>
                  <span className="block text-xs text-gray-500">{d}</span>
                </button>
              ))}
            </div>
            {modo === 'oficial' && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-gray-700">Guía oficial de base</p>
                <div className="flex flex-wrap gap-1.5">
                  {guiasOficiales.map(g => (
                    <button key={g.id} type="button" aria-pressed={baseId === g.id} onClick={() => setBaseId(g.id)}
                      className={cn('rounded-full px-3 py-1.5 text-sm', baseId === g.id ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>{g.nombre}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="nombre-guia" className="text-sm font-medium text-gray-700">Nombre de la guía *</label>
              <Input id="nombre-guia" placeholder="Ej: ISA Brown clima cálido" value={nuevoNombre} onChange={e => { setNuevoNombre(e.target.value); setErrorNombre('') }} />
              {errorNombre && <p className="text-sm text-red-600">{errorNombre}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAgregando(false)}>Cancelar</Button>
              {modo === 'oficial'
                ? <Button onClick={seguirAFases} disabled={trabajando}>Seguir a las Fases</Button>
                : <Button onClick={agregarGuia} disabled={trabajando}>Crear Guía</Button>}
            </DialogFooter>
            </>)}
          </DialogContent>
        </Dialog>
      </>
    )
  }
}
