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
import { Ic } from '@/components/ui/icon'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronDownIcon } from 'lucide-react'
import {
  LINEAS_PONEDORAS, cargarLineasReferencia, cargarReferencia, lineasDeLaFinca, referenciaParaLinea, semanaDeVida,
  type FilaReferencia, type LineaReferencia,
} from '@/lib/referencias'
import { nombreEtapa, cargarFases, colorDeTipo, type FaseAlimento } from '@/lib/programaAlimento'
import FasesAlimentoReferencia, { cambiaPorDeFase } from '@/components/agro/aves/referencias/FasesAlimentoReferencia'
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
                      <p className="text-xs text-gray-500">{nombreEtapa(f.categoria)}</p>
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

/**
 * El programa de alimentación: se elige la línea genética de la finca y se ve su programa en grande.
 * Solo hay dos botones: «Activar programa» y «Configurar».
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
  const [agregando, setAgregando] = useState(false)
  const [modo, setModo] = useState<'oficial' | 'cero'>('oficial')
  const [baseId, setBaseId] = useState('')
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [configurando, setConfigurando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [errorNombre, setErrorNombre] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [version, setVersion] = useState(0)

  const activos = lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido')
  const lineas = lineasDeLaFinca(fincaActual?.lineas_geneticas, activos.map(l => l.linea_genetica))
  
  const recargar = useCallback(async () => { setProgramas(await cargarLineasReferencia(createClient(), fincaId)) }, [fincaId])
  useEffect(() => { recargar() }, [recargar])

  if (!programas) return <Card><CardContent className="py-6 text-sm text-gray-400">Cargando programas…</CardContent></Card>

  const deLote = (l: LoteAves) => asignados[l.id] ?? l.referencia_id ?? ''
  const oficiales = programas.filter(p => !p.finca_id)
  const guiaDe = (x: string) => referenciaParaLinea(oficiales, x)
  // A la vista, solo las líneas con un programa activo; lo demás queda en Otras Guías
  const conPrograma = activos.filter(deLote).map(g => LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === deLote(g)) ?? g.linea_genetica)
  const conAves = activos.map(g => g.linea_genetica)
  const principales = [...new Set((conPrograma.some(Boolean) ? conPrograma : conAves.some(Boolean) ? conAves : lineas).filter((x): x is string => Boolean(x)))]
  const lineaActual = linea || principales[0] || lineas[0] || ''
  const pestanas = principales.includes(lineaActual) || !lineaActual ? principales : [...principales, lineaActual]
  const otrasLineas = LINEAS_PONEDORAS.filter(x => !pestanas.includes(x) && guiaDe(x))
  const galpones = activos.filter(l => l.linea_genetica === lineaActual)
  const oficial = guiaDe(lineaActual)
  // Los programas de esta línea: su guía, los de la finca y lo que estén usando sus galpones
  const opciones = programas.filter(p => p.id === oficial?.id || p.finca_id || galpones.some(g => deLote(g) === p.id))
  const enUso = new Set(activos.map(deLote).filter(Boolean))
  const visto = opciones.find(p => p.id === elegido) ?? opciones.find(p => enUso.has(p.id)) ?? opciones[0] ?? null
  const aLaVista = opciones.filter(p => enUso.has(p.id) || p.id === visto?.id)
  const otrosProgramas = opciones.filter(p => !aLaVista.includes(p))
  const galponesDe = visto ? activos.filter(g => deLote(g) === visto.id) : []
  const norm = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
  const nombresUsados = new Set(programas.flatMap(p => [norm(p.nombre), norm(nombrePrograma(p))]))
  // El banco: todas las guías, las oficiales de las líneas y las propias de la finca
  const lineaDe = (p: LineaReferencia) => p.finca_id
    ? LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === p.basada_en) ?? 'Sin línea'
    : LINEAS_PONEDORAS.find(x => guiaDe(x)?.id === p.id) ?? p.nombre
  const guiasDelBanco = programas
    .filter(p => p.finca_id || LINEAS_PONEDORAS.some(x => guiaDe(x)?.id === p.id))
    .sort((a, b) => Number(enUso.has(b.id)) - Number(enUso.has(a.id)) || Number(!!a.finca_id) - Number(!!b.finca_id) || a.nombre.localeCompare(b.nombre))
  const guiasOficiales = LINEAS_PONEDORAS.map(guiaDe).filter((g): g is LineaReferencia => !!g)
  const ver = (x: string, programa = '') => { setLinea(x); setElegido(programa); setActivando(false) }
  // Los gramos salen de la tabla semanal: la del programa o, si es propio, la de la guía de la línea
  const tablaId = visto ? (visto.finca_id ? visto.basada_en ?? oficial?.id ?? visto.id : visto.id) : null
  const hoy = hoyLocal()
  const aqui = galponesDe.filter(g => g.fecha_nacimiento)
    .map(g => ({ nombre: g.nombre, vida: semanaDeVida(g.fecha_nacimiento!, hoy) ?? 0 }))

  function abrirActiva(id?: string) {
    setGuiaElegida(id ?? visto?.id ?? '')
    setMarcados(new Set(galpones.map(g => g.id)))
    setBanco(false)
    setActivando(true)
  }

  async function activar() {
    if (!guiaElegida) { toast.error('Elige la guía que queda activa'); return }
    if (marcados.size === 0) { toast.error('Marca al menos un galpón'); return }
    setTrabajando(true)
    const { error } = await supabase.from('lotes_aves').update({ referencia_id: guiaElegida }).in('id', [...marcados])
    setTrabajando(false)
    if (error) { toast.error('No se pudo cambiar la guía activa'); return }
    setAsignados(prev => ({ ...prev, ...Object.fromEntries([...marcados].map(id => [id, guiaElegida])) }))
    toast.success(`Guía activa cambiada en ${marcados.size} galpón${marcados.size === 1 ? '' : 'es'}`)
    setActivando(false)
    onCambio?.()
  }

  function abrirAgregar(m: 'oficial' | 'cero', base?: string) {
    setModo(m)
    setBaseId(base ?? oficial?.id ?? guiasOficiales[0]?.id ?? '')
    setNuevoNombre('')
    setErrorNombre('')
    setConfigurando(false)
    setBanco(false)
    setAgregando(true)
  }

  async function agregarGuia() {
    const nombre = nuevoNombre.trim()
    if (!nombre) { setErrorNombre('Ponle un nombre a la guía'); return }
    if (nombresUsados.has(norm(nombre))) { setErrorNombre('Ya hay una guía con ese nombre: ponle otro'); return }
    if (modo === 'oficial' && !baseId) { setErrorNombre('Elige la guía oficial de base'); return }
    setTrabajando(true)
    let nueva: string | null = null
    if (modo === 'oficial') {
      const { data, error } = await dbGenerico(supabase).rpc('copiar_referencia', { p_linea: baseId, p_finca: fincaId, p_nombre: nombre })
      if (!error && data) nueva = data as string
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
    toast.success(modo === 'oficial' ? `«${nombre}» quedó en el banco: ajusta sus fases en Configurar` : `«${nombre}» quedó en el banco, sin fases todavía`)
  }

  async function borrar() {
    if (!visto?.finca_id) return
    if (activos.some(l => deLote(l) === visto.id)) { toast.error('Está en uso: deja activa otra guía en esos galpones antes de borrarla'); return }
    if (!borrando) { setBorrando(true); return }
    const { error } = await supabase.from('lineas_referencia').delete().eq('id', visto.id)
    setBorrando(false)
    if (error) { toast.error('No se pudo borrar el programa'); return }
    setElegido('')
    await recargar()
  }

  async function cambiarLineas(nombre: string, usa: boolean) {
    const nuevas = usa ? [...lineas, nombre] : lineas.filter(x => x !== nombre)
    if (nuevas.length === 0) { toast.error('La finca necesita al menos una línea'); return }
    const { error } = await supabase.from('fincas').update({ lineas_geneticas: nuevas }).eq('id', fincaId)
    if (error) { toast.error('No se pudieron guardar las líneas (solo el Administrador puede)'); return }
    await refetch()
  }

  return (
    <div className="space-y-4">
      {/* Línea genética */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {pestanas.map(x => (
          <button key={x} role="tab" aria-selected={x === lineaActual} onClick={() => ver(x)}
            className={cn('rounded-2xl border px-5 py-3 text-left transition-colors', x === lineaActual ? 'border-green-700 bg-green-700 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-green-600')}>
            <span className="block text-lg font-semibold leading-tight">{x}</span>
            <span className={cn('block text-xs', x === lineaActual ? 'text-green-100' : 'text-gray-400')}>
              {(n => `${n} ${n === 1 ? 'galpón' : 'galpones'}`)(activos.filter(l => l.linea_genetica === x).length)}
            </span>
          </button>
        ))}
        {otrasLineas.length + otrosProgramas.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-3 font-semibold text-gray-600 hover:border-green-600 hover:text-tinta">
              Otras Guías <ChevronDownIcon className="size-4 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 rounded-2xl p-1.5">
              {otrosProgramas.map(p => (
                <DropdownMenuItem key={p.id} onClick={() => ver(lineaActual, p.id)} className="cursor-pointer rounded-xl px-3 py-2.5 text-sm">{nombrePrograma(p)}</DropdownMenuItem>
              ))}
              {otrasLineas.map(x => (
                <DropdownMenuItem key={x} onClick={() => ver(x)} className="cursor-pointer rounded-xl px-3 py-2.5 text-sm">Guía {x}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <section className="superficie space-y-4 rounded-3xl p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-gray-900">{visto ? nombrePrograma(visto) : 'Sin programa para esta línea'}</p>
              <p className="text-sm text-gray-500">
                {visto && enUso.has(visto.id)
                  ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>{galponesDe.map(g => g.nombre).join(', ')}</>
                  : 'Solo de consulta: ningún galpón la usa.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {edita && <Button size="sm" disabled={!visto} onClick={() => abrirActiva()}><Ic n="listo" /> Guía Activa</Button>}
              <Button size="sm" variant="outline" onClick={() => setBanco(true)}><Ic n="diario" /> Banco de Guías</Button>
              {edita && <Button size="sm" variant="outline" onClick={() => abrirAgregar('oficial')}><Ic n="mas" /> Agregar Guía</Button>}
              {edita && <Button size="sm" variant="outline" onClick={() => { setConfigurando(true); setBorrando(false) }}><Ic n="ajustes" /> Configurar</Button>}
            </div>
          </div>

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

      <Dialog open={activando} onOpenChange={setActivando}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader><DialogTitle>Guía Activa · {lineaActual}</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-500">La guía activa es la que usa la app para sugerir el consumo y el alimento. Siempre hay una: al elegir otra, la anterior deja de usarse.</p>
          <div className="space-y-2">
            {opciones.map(p => (
              <label key={p.id} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm', guiaElegida === p.id && 'border-green-600 bg-green-50')}>
                <input type="radio" name="guia-activa" className="size-4" checked={guiaElegida === p.id} onChange={() => setGuiaElegida(p.id)} />
                <span className="font-medium">{nombrePrograma(p)}</span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{p.finca_id ? 'Propia' : 'Oficial'}</span>
                {enUso.has(p.id) && <span className="ml-auto rounded-full bg-green-600 px-2 py-0.5 text-xs font-semibold text-white">En uso</span>}
              </label>
            ))}
          </div>
          <p className="pt-1 text-sm font-semibold text-gray-700">¿En qué galpones?</p>
          <div className="space-y-2">
            {activos.length === 0 ? <p className="text-sm text-gray-400">No hay galpones con aves.</p> : activos.map(l => (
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
          <p className="text-sm text-gray-500">Todas las guías de la finca: las oficiales no se editan; las propias son copias con tu nombre.</p>
          <ul className="space-y-2">
            {guiasDelBanco.map(p => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-gray-100 p-3">
                <div className="min-w-40 flex-1">
                  <p className="font-semibold leading-tight text-tinta">{p.finca_id ? p.nombre : `Guía ${p.nombre}`}</p>
                  <p className="text-xs text-gray-500">{lineaDe(p)}</p>
                </div>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', p.finca_id ? 'bg-yema-100 text-tinta' : 'bg-gray-100 text-gray-600')}>{p.finca_id ? 'Propia' : 'Oficial'}</span>
                {enUso.has(p.id) && <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">En uso</span>}
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => { ver(lineaDe(p) === 'Sin línea' ? lineaActual : lineaDe(p), p.id); setBanco(false) }}>Ver</Button>
                  {edita && !enUso.has(p.id) && (
                    <Button size="sm" onClick={() => { ver(lineaDe(p) === 'Sin línea' ? lineaActual : lineaDe(p), p.id); abrirActiva(p.id) }}>Dejar Activa</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {edita && <Button variant="outline" onClick={() => abrirAgregar('oficial')}><Ic n="mas" /> Agregar Guía</Button>}
        </DialogContent>
      </Dialog>

      <Dialog open={agregando} onOpenChange={setAgregando}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Agregar Guía</DialogTitle></DialogHeader>
          <p className="text-sm font-semibold text-gray-700">¿En base a una guía oficial o desde cero?</p>
          <div className="grid grid-cols-2 gap-2">
            {([['oficial', 'En base a una guía oficial', 'Copia sus fases y las ajustas'], ['cero', 'Desde cero', 'Empieza sin fases']] as const).map(([m, t, d]) => (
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
            <Button onClick={agregarGuia} disabled={trabajando}>Crear Guía</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={configurando} onOpenChange={v => { setConfigurando(v); if (!v) setVersion(x => x + 1) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Configurar · {lineaActual}</DialogTitle></DialogHeader>

          <section className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">1. Líneas genéticas de la finca</p>
            <div className="flex flex-wrap gap-2">
              {LINEAS_PONEDORAS.map(x => (
                <button key={x} onClick={() => cambiarLineas(x, !lineas.includes(x))} aria-pressed={lineas.includes(x)}
                  className={cn('rounded-full border px-3 py-1.5 text-sm', lineas.includes(x) ? 'border-green-700 bg-green-50 font-medium text-green-900' : 'border-gray-200 text-gray-500')}>
                  {lineas.includes(x) ? '✓ ' : ''}{x}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400">En toda la app solo salen las líneas marcadas.</p>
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
            ) : <p className="text-sm text-gray-500">Esta línea no tiene guía oficial: crea la tuya con Agregar Guía.</p>}
          </section>

        </DialogContent>
      </Dialog>
    </div>
  )
}
