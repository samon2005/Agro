'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { usePermisos, useRolFinca } from '@/components/agro/RolProvider'
import { useFinca } from '@/components/agro/FincaProvider'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Ic } from '@/components/ui/icon'
import { ChevronDownIcon, EyeIcon } from 'lucide-react'
import {
  LINEAS_PONEDORAS, cargarLineasReferencia, cargarReferencia, guiaActivaDeLinea, guiaEnUsoDeLinea, guiasDeLinea, lineasDeLaFinca, referenciaParaLinea, semanaDeVida,
  type FilaReferencia, type LineaReferencia,
} from '@/lib/referencias'
import { nombreEtapa, cargarFases, colorDeTipo, type FaseAlimento } from '@/lib/programaAlimento'
import { EditorFases, FASE_VACIA, aBorrador, cambiaPorDeFase, filasDeFases, type BorradorFase } from '@/components/agro/aves/referencias/FasesAlimentoReferencia'
import { TIPOS_DOCUMENTO, faseDeDocumento, leerDocumento, type GuiaLeida } from '@/lib/guiaDocumento'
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

const nuevaClave = () => `nueva-${Math.random().toString(36).slice(2)}`

/** CB-163: las guías que salen de un documento llevan su propia tabla: solo lo que dice el documento */
const esDeDocumento = (l: LineaReferencia) => l.codigo.startsWith('doc-')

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
      {datos.fases.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Esta guía todavía no tiene fases. Ponlas con el lápiz del <strong>Banco de Guías</strong>.</p>}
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
                      {!g.finca_id && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] font-semibold text-gray-600">Oficial</span>}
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
 * línea con su guía activa (CB-162: una sola, se cambia tocándola en el Banco). Quien lo completa puede ser
 * el Dueño, el Administrador o el Zootecnista.
 */
export default function ProgramaFinca({ fincaId, lotes, onCambio }: Props) {
  const supabase = createClient()
  const { manejarLotes: edita } = usePermisos()
  // El Asesor agrega y edita guías, pero no decide cuál queda activa (CB-155)
  const rol = useRolFinca()
  const activa = edita && rol !== 'asesor'
  const { fincaActual, refetch } = useFinca()
  const [programas, setProgramas] = useState<LineaReferencia[] | null>(null)
  const [linea, setLinea] = useState('')
  const [asignados, setAsignados] = useState<Record<string, string>>({})
  const [banco, setBanco] = useState(false)
  // CB-164: lo que se está haciendo con una guía del Banco (sin nada, la lista)
  const [enBanco, setEnBanco] = useState<{ que: 'ver' | 'activar' | 'borrar' | 'editar'; guia: LineaReferencia; linea: string } | null>(null)
  const [edicion, setEdicion] = useState<{ nombre: string; fases: BorradorFase[] } | null>(null)
  const [abiertas, setAbiertas] = useState<Set<string> | null>(null)
  const [agregando, setAgregando] = useState(false)
  const [modo, setModo] = useState<'oficial' | 'cero' | 'documento'>('oficial')
  const [baseId, setBaseId] = useState('')
  const [configurando, setConfigurando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [errorNombre, setErrorNombre] = useState('')
  // CB-157: las fases de la oficial, para ajustarlas antes de crear la copia
  const [fasesNuevas, setFasesNuevas] = useState<{ base: string; originales: string; fases: BorradorFase[] } | null>(null)
  const [enFases, setEnFases] = useState(false)
  // CB-163: la línea y el documento, y lo que la IA leyó (una guía por cada línea que traiga)
  const [lineaDoc, setLineaDoc] = useState('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [errorDoc, setErrorDoc] = useState('')
  const [leidas, setLeidas] = useState<GuiaLeida[] | null>(null)
  const lectura = useRef(0)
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
  const oficial = guiaDe(lineaActual)
  // CB-162: la pestaña muestra una sola guía por línea, la activa
  const activaDe = (x: string) => guiaEnUsoDeLinea(programas, activasFinca, activos.map(l => ({ ...l, referencia_id: deLote(l) || null })), x)
  const visto = activaDe(lineaActual)
  const galponesDe = (p: LineaReferencia) => activos.filter(g => deLote(g) === p.id)
  const norm = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
  const nombreRepetido = (n: string, menos?: string) => programas.some(p => p.id !== menos && (norm(p.nombre) === norm(n) || norm(nombrePrograma(p)) === norm(n)))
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
  const ver = (x: string) => setLinea(x)
  // Los gramos salen de la tabla semanal: la del programa o, si es propio, la de la guía de la línea
  const tablaDe = (p: LineaReferencia) => (!p.finca_id || esDeDocumento(p) ? p.id : p.basada_en ?? guiaDe(lineaDe(p))?.id ?? p.id)
  const hoy = hoyLocal()
  const aquiHoy = (p: LineaReferencia) => galponesDe(p).filter(g => g.fecha_nacimiento)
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
    if (await dejarActivas(elegidas)) { ver(xs[0] ?? lineaActual); toast.success('Guía activa guardada') }
  }

  /** Deja esas guías activas (una por línea). Los galpones que ya usan otra guía no cambian (CB-164) */
  async function dejarActivas(elegidas: Record<string, string>): Promise<boolean> {
    if (!await guardarPrograma(null, activasCon(elegidas))) return false
    // Los galpones de la línea que se registraron sin guía toman la que quedó activa
    const sinGuia = activos.filter(l => l.linea_genetica && elegidas[l.linea_genetica] && !deLote(l))
    if (sinGuia.length > 0) {
      await Promise.all(sinGuia.map(l => supabase.from('lotes_aves').update({ referencia_id: elegidas[l.linea_genetica!] }).eq('id', l.id)))
      setAsignados(prev => ({ ...prev, ...Object.fromEntries(sinGuia.map(l => [l.id, elegidas[l.linea_genetica!]])) }))
      onCambio?.()
    }
    return true
  }

  const cerrarBanco = () => { setBanco(false); setEnBanco(null); setEdicion(null) }

  async function activar(guia: LineaReferencia, x: string) {
    if (await dejarActivas({ [x]: guia.id })) {
      setEnBanco(null)
      if (lineas.includes(x)) setLinea(x)
      toast.success(`«${nombrePrograma(guia)}» quedó activa para ${x}`)
    }
  }

  /** Por qué una guía de la finca no se puede borrar, o null si se puede */
  function noSeBorra(p: LineaReferencia, x: string): string | null {
    const usan = galponesDe(p)
    if (usan.length > 0) return `No se puede borrar: la usa ${usan.map(g => g.nombre).join(', ')}. Cámbiale primero la guía en Configurar galpón.`
    if (activasFinca.includes(p.id) || activaDe(x)?.id === p.id) return `No se puede borrar: es la guía activa de ${x}. Deja activa otra primero.`
    return null
  }

  async function borrar(guia: LineaReferencia) {
    setTrabajando(true)
    const { data, error } = await supabase.from('lineas_referencia').delete().eq('id', guia.id).select('id')
    setTrabajando(false)
    if (error || !data?.length) { toast.error('No se pudo borrar la guía'); return }
    setEnBanco(null)
    await recargar()
    toast.success(`«${guia.nombre}» se borró`)
  }

  /** CB-164: el lápiz abre el nombre y las fases */
  async function abrirEdicion(guia: LineaReferencia, x: string) {
    setTrabajando(true)
    const [fases, tabla] = await Promise.all([cargarFases(supabase, guia.id), esDeDocumento(guia) ? cargarReferencia(supabase, guia.id) : null])
    setTrabajando(false)
    setEdicion({
      nombre: guia.nombre,
      fases: fases.map(f => ({ ...aBorrador(f), ...(tabla ? { pesoAve: (v => (v == null ? '' : String(Number(v))))(tabla.get(f.hasta_semana ?? f.desde_semana ?? -1)?.peso_ave_min_g) } : {}) })),
    })
    setErrorNombre('')
    setEnBanco({ que: 'editar', guia, linea: x })
  }

  /** Guarda el nombre y las fases de una sola vez; sin guía, crea la que salió de un documento */
  async function guardarGuia(id: string | null, nombre: string, fases: BorradorFase[]): Promise<boolean> {
    const filas = filasDeFases(fases)
    if (typeof filas === 'string') { toast.error(filas); return false }
    setTrabajando(true)
    const { error } = await dbGenerico(supabase).rpc('guardar_guia_finca', {
      p_finca: fincaId, p_linea: id, p_base: id ? null : guiaDe(lineaDoc)?.id ?? null, p_nombre: nombre, p_fases: filas,
    })
    setTrabajando(false)
    if (error) {
      if (error.hint === 'nombre_repetido') setErrorNombre('Ya hay una guía con ese nombre: ponle otro')
      toast.error(error.hint ? error.message : 'No se pudo guardar la guía')
      return false
    }
    await recargar()
    setVersion(v => v + 1)
    return true
  }

  async function guardarEdicion() {
    if (!enBanco || !edicion) return
    const nombre = edicion.nombre.trim()
    const error = !nombre ? 'Ponle un nombre a la guía' : nombreRepetido(nombre, enBanco.guia.id) ? 'Ya hay una guía con ese nombre: ponle otro' : ''
    setErrorNombre(error)
    if (error) { toast.error(error); return }
    if (await guardarGuia(enBanco.guia.id, nombre, edicion.fases)) {
      setEnBanco(null); setEdicion(null)
      toast.success(`«${nombre}» quedó guardada`)
    }
  }

  function abrirAgregar() {
    setModo('oficial')
    setBaseId(oficial?.id ?? guiasOficiales[0]?.id ?? '')
    setNuevoNombre('')
    setErrorNombre('')
    setFasesNuevas(null)
    setEnFases(false)
    setLineaDoc(oficial ? lineaActual : '')
    setArchivo(null)
    setErrorDoc('')
    setLeidas(null)
    setLeyendo(false)
    cerrarBanco()
    setAgregando(true)
  }

  function nombreValido() {
    const nombre = nuevoNombre.trim()
    const error = !nombre ? 'Ponle un nombre a la guía'
      : nombreRepetido(nombre) ? 'Ya hay una guía con ese nombre: ponle otro'
      : modo === 'oficial' && !baseId ? 'Elige la guía oficial de base'
        : modo === 'documento' && !lineaDoc ? 'Elige la línea genética' : ''
    setErrorNombre(error)
    return !error
  }

  /** CB-157: con el nombre puesto se abren las fases de la oficial. Nada se guarda todavía */
  async function seguirAFases() {
    if (!nombreValido()) return
    if (modo === 'cero') {
      if (fasesNuevas?.base !== 'cero') setFasesNuevas({ base: 'cero', originales: '', fases: [] })
    } else if (fasesNuevas?.base !== baseId) {
      setTrabajando(true)
      const fases = (await cargarFases(supabase, baseId)).map(aBorrador)
      setTrabajando(false)
      if (fases.length === 0) { toast.error('No se pudieron leer las fases de la guía: intenta otra vez'); return }
      setFasesNuevas({ base: baseId, originales: JSON.stringify(fases), fases })
    }
    setEnFases(true)
  }

  /** CB-163: la IA lee el documento; lo leído queda en pantalla para revisarlo. Nada se guarda todavía */
  async function leer() {
    if (!nombreValido()) return
    if (!archivo) { setErrorDoc('Elige el documento de la guía'); return }
    setErrorDoc('')
    setLeidas(null)
    setLeyendo(true)
    const esta = ++lectura.current
    const r = await leerDocumento(fincaId, archivo)
    // Se cerró o se volvió a empezar mientras leía
    if (esta !== lectura.current) return
    setLeyendo(false)
    if ('error' in r) { setErrorDoc(r.error); return }
    if (r.guias.length > 1) setLeidas(r.guias)
    else usarLeida(r.guias[0])
  }

  function usarLeida(g: GuiaLeida) {
    setLeidas(null)
    setFasesNuevas({ base: 'documento', originales: '', fases: g.fases.map(faseDeDocumento).map(f => ({ ...f, id: nuevaClave(), categoria: f.categoria || FASE_VACIA.categoria })) })
    setEnFases(true)
  }

  function seguirAMano() {
    if (!nombreValido()) return
    setFasesNuevas({ base: 'documento', originales: '', fases: [{ ...FASE_VACIA, pesoAve: '' }] })
    setErrorDoc('')
    setEnFases(true)
  }

  function cerrarAgregar() { lectura.current++; setLeyendo(false); setAgregando(false) }

  async function agregarGuia() {
    if (!nombreValido()) { setEnFases(false); return }
    const nombre = nuevoNombre.trim()
    if (modo === 'documento') {
      if (!fasesNuevas || fasesNuevas.fases.length === 0) { toast.error('Agrega al menos una fase'); return }
      if (await guardarGuia(null, nombre, fasesNuevas.fases)) { setAgregando(false); toast.success(`«${nombre}» quedó en el Banco de Guías`) }
      return
    }
    const cambiadas = fasesNuevas && JSON.stringify(fasesNuevas.fases) !== fasesNuevas.originales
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
      if (nueva && filas?.length) {
        const { error: errorFases } = await dbGenerico(supabase).rpc('guardar_fases_alimento', { p_linea: nueva, p_fases: filas })
        if (errorFases) { await supabase.from('lineas_referencia').delete().eq('id', nueva); nueva = null }
      }
    }
    setTrabajando(false)
    if (!nueva) { toast.error('No se pudo crear la guía'); return }
    await recargar()
    setAgregando(false)
    toast.success(`«${nombre}» quedó en el Banco de Guías`)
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
              <p className="text-sm text-gray-500">La guía activa es la que usa la app para sugerir el consumo y el alimento. Ya viene la guía oficial de cada línea: cámbiala si prefieres una propia. Después la cambias en el Banco de Guías, tocando la que quieras usar.</p>
            </div>
            <ElegirGuias lineas={lineas} guiasDe={guiasDeLaLinea} elegidas={elegidasPaso(lineas)} puede={activa}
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
        {activa && porAgregar.length > 0 && (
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
          {edita && <Button size="sm" variant="outline" onClick={abrirAgregar}><Ic n="mas" /> Agregar Guía</Button>}
          {activa && <Button size="sm" variant="outline" onClick={() => { setConfigurando(true); setQuitando('') }}><Ic n="ajustes" /> Configurar</Button>}
        </div>
      </div>

      <section className="superficie space-y-4 rounded-3xl p-5 md:p-6">
          <div>
            <div>
              <p className="text-xl font-semibold text-gray-900">{visto ? nombrePrograma(visto) : 'Sin guía activa para esta línea'}</p>
              <p className="text-sm text-gray-500">
                {visto && enUso.has(visto.id)
                  ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>{galponesDe(visto).map(g => g.nombre).join(', ')}</>
                  : visto ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">Activa</span>Ningún galpón la usa todavía.</>
                    : 'Déjala activa desde el Banco de Guías.'}
              </p>
            </div>
          </div>

          {/* Una línea de la finca que todavía no tiene su guía activa */}
          {sinGuiaActiva.includes(lineaActual) && !visto && (
            <div className="space-y-3 rounded-2xl border border-dashed border-gray-300 p-4">
              <p className="text-sm font-semibold text-gray-700">Deja activa la guía de {lineaActual}</p>
              <ElegirGuias lineas={[lineaActual]} guiasDe={guiasDeLaLinea} elegidas={elegidasPaso([lineaActual])} puede={activa}
                onElegir={(x, id) => setGuiasPaso(prev => ({ ...prev, [x]: id }))} onGuardar={() => guardarGuiasPaso([lineaActual])} guardando={trabajando} textoBoton="Dejar Activa" />
            </div>
          )}
          {!visto && !sinGuiaActiva.includes(lineaActual) && guiasDeLaLinea(lineaActual).length === 0 && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Esta línea no tiene guía oficial: crea la tuya con <strong>Agregar Guía</strong>.</p>
          )}

          {visto?.fuente && (
            <p className="text-xs text-gray-500">
              Fuente: {visto.fuente}.{' '}
              {visto.url && <a href={visto.url} target="_blank" rel="noreferrer" className="font-semibold text-monte underline">Abrir la Guía Oficial</a>}
            </p>
          )}

          {visto && <VistaPrograma key={`${visto.id}-${version}`} programaId={visto.id} tablaId={tablaDe(visto)} aqui={aquiHoy(visto)} />}
      </section>

      {BancoYAgregar()}

      <Dialog open={configurando} onOpenChange={setConfigurando}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Configurar</DialogTitle></DialogHeader>

          <section className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">Líneas genéticas de la finca</p>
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

        </DialogContent>
      </Dialog>
    </div>
  )

  /** El Banco de Guías (por línea) y Agregar Guía: salen en los pasos y en el programa */
  function BancoYAgregar() {
    const icono = 'inline-flex size-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-white hover:text-tinta'
    const titulo = !enBanco ? 'Banco de Guías'
      : enBanco.que === 'ver' ? nombrePrograma(enBanco.guia)
        : enBanco.que === 'editar' ? `Editar «${enBanco.guia.nombre}»`
          : enBanco.que === 'borrar' ? 'Eliminar guía' : 'Cambiar la guía activa'
    return (
      <>
        <Dialog open={banco} onOpenChange={v => { if (v) setBanco(true); else cerrarBanco() }}>
          <DialogContent className={cn('max-h-[90vh] overflow-y-auto', enBanco?.que === 'ver' ? 'sm:max-w-4xl' : enBanco?.que === 'editar' ? 'sm:max-w-3xl' : 'sm:max-w-xl')}>
            <DialogHeader><DialogTitle>{titulo}</DialogTitle></DialogHeader>

            {enBanco?.que === 'ver' && (
              <>
                <VistaPrograma key={`${enBanco.guia.id}-${version}`} programaId={enBanco.guia.id} tablaId={tablaDe(enBanco.guia)} aqui={aquiHoy(enBanco.guia)} />
                <DialogFooter><Button variant="outline" onClick={() => setEnBanco(null)}>Volver al Banco</Button></DialogFooter>
              </>
            )}

            {enBanco?.que === 'activar' && (
              <>
                <p className="text-base text-tinta">¿Dejar «{nombrePrograma(enBanco.guia)}» como la guía activa de {enBanco.linea}?</p>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEnBanco(null)}>No</Button>
                  <Button disabled={trabajando} onClick={() => activar(enBanco.guia, enBanco.linea)}>Sí</Button>
                </DialogFooter>
              </>
            )}

            {enBanco?.que === 'borrar' && (
              <>
                <p className="text-base text-tinta">¿Eliminar «{enBanco.guia.nombre}» del Banco de Guías? No se puede recuperar.</p>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEnBanco(null)}>No</Button>
                  <Button disabled={trabajando} className="bg-red-600 text-white hover:bg-red-700" onClick={() => borrar(enBanco.guia)}>Sí, eliminar</Button>
                </DialogFooter>
              </>
            )}

            {enBanco?.que === 'editar' && edicion && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="editar-nombre-guia" className="text-sm font-medium text-gray-700">Nombre de la guía *</label>
                  <Input id="editar-nombre-guia" value={edicion.nombre} onChange={e => { setEdicion({ ...edicion, nombre: e.target.value }); setErrorNombre('') }} />
                  {errorNombre && <p className="text-sm text-red-600">{errorNombre}</p>}
                </div>
                <EditorFases fases={edicion.fases} onCambiar={fases => setEdicion({ ...edicion, fases })} />
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setEnBanco(null); setEdicion(null) }}>Cancelar</Button>
                  <Button onClick={guardarEdicion} disabled={trabajando}>{trabajando ? 'Guardando…' : 'Guardar Guía'}</Button>
                </DialogFooter>
              </>
            )}

            {!enBanco && (<>
            {activa && <p className="text-sm text-gray-500">Toca una guía para dejarla activa en su línea.</p>}
            <div className="space-y-3">
              {seccionesBanco.map(sec => {
                // CB-159: cada línea tiene una sola guía activa, en verde
                const activaId = activaDe(sec.linea)?.id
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
                      {sec.guias.map(p => {
                        const enEsta = p.id === activaId
                        const nGalpones = galponesDe(p).length
                        const seActiva = activa && !enEsta && sec.linea !== 'Sin línea'
                        const datos = (
                          <>
                            <span className="font-semibold leading-tight text-tinta">{nombrePrograma(p)}</span>
                            {!p.finca_id && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">Oficial</span>}
                            {enEsta ? <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>
                              : nGalpones > 0 && <span className="text-xs text-gray-600">En {nGalpones} {nGalpones === 1 ? 'galpón' : 'galpones'}</span>}
                          </>
                        )
                        const fila = 'flex min-h-14 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 rounded-l-2xl px-3 py-2 text-left'
                        return (
                          <li key={p.id} className={cn('flex items-center rounded-2xl border transition-colors', enEsta ? 'border-green-700 bg-green-100' : seActiva ? 'border-gray-200 hover:border-green-600 hover:bg-green-50' : 'border-gray-200')}>
                            {seActiva
                              ? <button type="button" className={fila} onClick={() => setEnBanco({ que: 'activar', guia: p, linea: sec.linea })}>{datos}</button>
                              : <div className={fila}>{datos}</div>}
                            <div className="flex shrink-0 pr-1.5">
                              <button type="button" className={icono} title="Ver" aria-label={`Ver ${nombrePrograma(p)}`} onClick={() => setEnBanco({ que: 'ver', guia: p, linea: sec.linea })}><EyeIcon className="size-4" /></button>
                              {edita && p.finca_id && (<>
                                <button type="button" className={icono} title="Editar" aria-label={`Editar ${p.nombre}`} disabled={trabajando} onClick={() => abrirEdicion(p, sec.linea)}><Ic n="editar" className="size-4" /></button>
                                <button type="button" className={cn(icono, 'hover:text-red-600')} title="Eliminar" aria-label={`Eliminar ${p.nombre}`}
                                  onClick={() => { const motivo = noSeBorra(p, sec.linea); if (motivo) toast.error(motivo); else setEnBanco({ que: 'borrar', guia: p, linea: sec.linea }) }}><Ic n="borrar" className="size-4" /></button>
                              </>)}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>
                )
              })}
            </div>
            {edita && <Button variant="outline" onClick={abrirAgregar}><Ic n="mas" /> Agregar Guía</Button>}
            </>)}
          </DialogContent>
        </Dialog>

        <Dialog open={agregando} onOpenChange={v => { if (!v) cerrarAgregar() }}>
          <DialogContent className={cn('max-h-[90vh] overflow-y-auto', enFases ? 'sm:max-w-3xl' : 'sm:max-w-xl')}>
            <DialogHeader><DialogTitle>{enFases ? `Fases de «${nuevoNombre.trim()}»` : 'Agregar Guía'}</DialogTitle></DialogHeader>
            {enFases && fasesNuevas ? (
              <>
                {modo === 'oficial' && <p className="text-sm text-gray-500">Parte de la Guía {guiasOficiales.find(g => g.id === baseId)?.nombre}. La oficial no cambia.</p>}
                {modo === 'documento' && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Revisa las fases contra tu documento antes de guardar. Lo que dice <strong>Falta</strong> no se encontró: complétalo o déjalo vacío.</p>}
                <EditorFases fases={fasesNuevas.fases} marcarVacios={modo === 'documento'} onCambiar={fases => setFasesNuevas({ ...fasesNuevas, fases })} />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEnFases(false)}>Atrás</Button>
                  <Button onClick={agregarGuia} disabled={trabajando}>{trabajando ? 'Guardando…' : 'Guardar Guía'}</Button>
                </DialogFooter>
              </>
            ) : leidas ? (
              <>
                <p className="text-sm text-gray-700">El documento trae la guía de varias líneas. ¿Cuál quieres para «{nuevoNombre.trim()}»?</p>
                <div className="space-y-2">
                  {leidas.map((g, i) => (
                    <button key={i} type="button" onClick={() => usarLeida(g)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-gray-200 px-4 py-3 text-left hover:border-green-600 hover:bg-green-50">
                      <span className="font-semibold text-tinta">{g.linea ?? `Guía ${i + 1}`}</span>
                      <span className="text-sm text-gray-500">{g.fases.length} {g.fases.length === 1 ? 'fase' : 'fases'}</span>
                    </button>
                  ))}
                </div>
                <DialogFooter><Button variant="outline" onClick={() => setLeidas(null)}>Atrás</Button></DialogFooter>
              </>
            ) : (<>
            <p className="text-sm font-semibold text-gray-700">¿Cómo quieres hacer la guía?</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {([['oficial', 'En base a una guía oficial', 'Ajustas sus fases antes de guardar'], ['cero', 'Desde cero', 'Escribes tú las fases'], ['documento', 'Desde un documento', 'La IA lo lee y llena las fases']] as const).map(([m, t, d]) => (
                <button key={m} type="button" aria-pressed={modo === m} disabled={leyendo} onClick={() => { setModo(m); setErrorNombre(''); setErrorDoc('') }}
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
            {modo === 'documento' && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-gray-700">Línea genética *</p>
                <div className="flex flex-wrap gap-1.5">
                  {LINEAS_PONEDORAS.filter(guiaDe).map(x => (
                    <button key={x} type="button" aria-pressed={lineaDoc === x} disabled={leyendo} onClick={() => { setLineaDoc(x); setErrorNombre('') }}
                      className={cn('rounded-full px-3 py-1.5 text-sm', lineaDoc === x ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>{x}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="nombre-guia" className="text-sm font-medium text-gray-700">Nombre de la guía *</label>
              <Input id="nombre-guia" placeholder="Ej: ISA Brown clima cálido" value={nuevoNombre} disabled={leyendo} onChange={e => { setNuevoNombre(e.target.value); setErrorNombre('') }} />
              {errorNombre && <p className="text-sm text-red-600">{errorNombre}</p>}
            </div>
            {modo === 'documento' && (
              <div className="space-y-1.5">
                <label htmlFor="documento-guia" className="text-sm font-medium text-gray-700">Documento *</label>
                <Input id="documento-guia" type="file" accept={TIPOS_DOCUMENTO} disabled={leyendo} onChange={e => { setArchivo(e.target.files?.[0] ?? null); setErrorDoc('') }} />
                <p className="text-xs text-gray-500">PDF de hasta 4 MB, foto o Excel (.xlsx). El documento no se guarda.</p>
                {leyendo && <p role="status" className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-900"><Ic n="ciclo" className="size-4 animate-spin" /> Leyendo el documento. Puede tardar un par de minutos.</p>}
                {errorDoc && (
                  <div role="alert" className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                    <p>{errorDoc}</p>
                    {archivo && <Button size="sm" variant="outline" onClick={seguirAMano}>Llenar las fases a mano</Button>}
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={cerrarAgregar}>Cancelar</Button>
              {modo === 'documento'
                ? <Button onClick={leer} disabled={leyendo}>{leyendo ? 'Leyendo…' : 'Leer Documento'}</Button>
                : <Button onClick={seguirAFases} disabled={trabajando}>Seguir a las Fases</Button>}
            </DialogFooter>
            </>)}
          </DialogContent>
        </Dialog>
      </>
    )
  }
}
