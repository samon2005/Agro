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

/** g por ave al día que dice la guía en las semanas de la fase */
function consumoDe(f: FaseAlimento, tabla: Map<number, FilaReferencia>): string | null {
  // Los gramos que la finca puso en la fase mandan sobre la tabla
  if (f.consumo_g != null) return `${Number(f.consumo_g).toLocaleString('es-CO')}`
  if (f.desde_semana == null) return null
  const valores: number[] = []
  for (let s = f.desde_semana; s <= (f.hasta_semana ?? 120); s++) {
    const fila = tabla.get(s)
    if (fila?.consumo_min_g != null) valores.push(Number(fila.consumo_min_g))
    if (fila?.consumo_max_g != null) valores.push(Number(fila.consumo_max_g))
  }
  if (!valores.length) return null
  const min = Math.round(Math.min(...valores)), max = Math.round(Math.max(...valores))
  return min === max ? `${min}` : `${min}–${max}`
}

/** La línea de tiempo del programa: una tarjeta grande por fase, con las semanas en grande */
function VistaPrograma({ programaId, tablaId, aqui }: { programaId: string; tablaId: string | null; aqui: { nombre: string; vida: number }[] }) {
  const [datos, setDatos] = useState<{ id: string; fases: FaseAlimento[]; tabla: Map<number, FilaReferencia> } | null>(null)
  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    Promise.all([cargarFases(supabase, programaId), tablaId ? cargarReferencia(supabase, tablaId) : Promise.resolve(new Map<number, FilaReferencia>())])
      .then(([fases, tabla]) => { if (vigente) setDatos({ id: programaId, fases, tabla }) })
    return () => { vigente = false }
  }, [programaId, tablaId])

  if (datos?.id !== programaId) return <p className="py-6 text-sm text-gray-400">Cargando el programa…</p>
  if (!datos.fases.length) return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Este programa todavía no tiene fases. Toca <strong>Configurar</strong> para definirlas.</p>

  // Una sola línea de tiempo: se lee de arriba abajo, en el orden en que come el ave
  return (
    <ol>
      {datos.fases.map((f, i) => {
        const color = colorDeTipo(f.categoria)
        const hoy = f.desde_semana == null ? [] : aqui.filter(g => g.vida >= f.desde_semana! && g.vida <= (f.hasta_semana ?? 999))
        const gramos = consumoDe(f, datos.tabla)
        const cambia = cambiaPorDeFase(f)
        const ultima = i === datos.fases.length - 1
        return (
          <li key={f.id} className="relative flex gap-4 pb-2">
            <div aria-hidden className="relative flex w-4 shrink-0 justify-center">
              {!ultima && <span className="absolute top-6 -bottom-6 w-0.5 bg-gray-200" />}
              <span className={cn('relative mt-5 size-4 rounded-full ring-4 ring-white', color.barra)} />
            </div>
            <div className={cn('min-w-0 flex-1 rounded-2xl px-4 py-3', hoy.length && 'bg-green-50')}>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <p className="w-28 shrink-0 leading-tight">
                  <span className="block text-xs text-gray-500">{f.desde_semana == null ? 'Según' : f.hasta_semana == null ? 'Desde la semana' : 'Semanas'}</span>
                  <span className="block font-heading text-2xl font-bold tabular-nums text-tinta">
                    {f.desde_semana == null ? 'Postura' : f.hasta_semana == null || f.hasta_semana === f.desde_semana ? f.desde_semana : `${f.desde_semana}–${f.hasta_semana}`}
                  </span>
                </p>
                <div className="min-w-40 flex-1">
                  <p className="font-semibold leading-tight text-tinta">{f.nombre}</p>
                  <p className="text-sm text-gray-500">{nombreEtapa(f.categoria)}</p>
                </div>
                {gramos && (
                  <p className="leading-tight sm:w-28">
                    <span className="block font-heading text-xl font-bold tabular-nums text-tinta">{gramos} <span className="text-sm font-medium text-gray-500">g</span></span>
                    <span className="text-xs text-gray-500">por ave al día</span>
                  </p>
                )}
                {cambia !== '—' && (
                  <p className="leading-tight sm:w-40">
                    <span className="block text-sm font-semibold text-tinta">{cambia}</span>
                    <span className="text-xs text-gray-500">{f.categoria !== 'postura' ? 'para pasar a la siguiente' : 'mientras se mantenga'}</span>
                  </p>
                )}
              </div>
              {hoy.length > 0 && (
                <p className="mt-2 text-sm font-semibold text-monte">
                  <Ic n="ubicacion" className="size-3.5" /> Aquí hoy: {hoy.map(g => `${g.nombre} (semana ${g.vida})`).join(', ')}
                </p>
              )}
              {f.notas && <p className="mt-1 whitespace-pre-line text-xs text-gray-500">{f.notas}</p>}
            </div>
          </li>
        )
      })}
    </ol>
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
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [configurando, setConfigurando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [version, setVersion] = useState(0)

  const activos = lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido')
  const lineas = lineasDeLaFinca(fincaActual?.lineas_geneticas, activos.map(l => l.linea_genetica))
  const lineaActual = lineas.includes(linea) ? linea : lineas[0] ?? ''

  const recargar = useCallback(async () => { setProgramas(await cargarLineasReferencia(createClient(), fincaId)) }, [fincaId])
  useEffect(() => { recargar() }, [recargar])

  if (!programas) return <Card><CardContent className="py-6 text-sm text-gray-400">Cargando programas…</CardContent></Card>

  const deLote = (l: LoteAves) => asignados[l.id] ?? l.referencia_id ?? ''
  const galpones = activos.filter(l => l.linea_genetica === lineaActual)
  const oficial = referenciaParaLinea(programas.filter(p => !p.finca_id), lineaActual)
  // Los programas de esta línea: su guía, los de la finca y lo que estén usando sus galpones
  const opciones = programas.filter(p => p.id === oficial?.id || p.finca_id || galpones.some(g => deLote(g) === p.id))
  const enUso = new Set(galpones.map(deLote).filter(Boolean))
  const visto = opciones.find(p => p.id === elegido) ?? opciones.find(p => enUso.has(p.id)) ?? opciones[0] ?? null
  // Los gramos salen de la tabla semanal: la del programa o, si es propio, la de la guía de la línea
  const tablaId = visto ? (visto.finca_id ? visto.basada_en ?? oficial?.id ?? visto.id : visto.id) : null
  const hoy = hoyLocal()
  const aqui = galpones.filter(g => visto && deLote(g) === visto.id && g.fecha_nacimiento)
    .map(g => ({ nombre: g.nombre, vida: semanaDeVida(g.fecha_nacimiento!, hoy) ?? 0 }))

  async function activar() {
    if (!visto || marcados.size === 0) { toast.error('Marca al menos un galpón'); return }
    setTrabajando(true)
    const { error } = await supabase.from('lotes_aves').update({ referencia_id: visto.id }).in('id', [...marcados])
    setTrabajando(false)
    if (error) { toast.error('No se pudo activar el programa'); return }
    setAsignados(prev => ({ ...prev, ...Object.fromEntries([...marcados].map(id => [id, visto.id])) }))
    toast.success(`Programa activado en ${marcados.size} galpón${marcados.size === 1 ? '' : 'es'}`)
    setActivando(false)
    onCambio?.()
  }

  async function copiar() {
    if (!visto) return
    setTrabajando(true)
    const { data, error } = await dbGenerico(supabase).rpc('copiar_referencia', { p_linea: visto.id, p_finca: fincaId, p_nombre: `${visto.nombre} (finca)` })
    setTrabajando(false)
    if (error || !data) { toast.error('No se pudo crear el programa de la finca'); return }
    await recargar()
    setElegido(data as string)
    toast.success('Ya tienes una copia tuya: ajusta sus fases')
  }

  async function desdeCero() {
    const nombre = nuevoNombre.trim()
    if (!nombre) { toast.error('Ponle un nombre al programa'); return }
    setTrabajando(true)
    const { data, error } = await supabase.from('lineas_referencia')
      .insert({ finca_id: fincaId, codigo: `finca-${Date.now().toString(36)}`, nombre, especie: 'aves_ponedoras', basada_en: oficial?.id ?? null })
      .select('id').single()
    setTrabajando(false)
    if (error || !data) { toast.error('No se pudo crear el programa'); return }
    setNuevoNombre('')
    await recargar()
    setElegido(data.id)
  }

  async function borrar() {
    if (!visto?.finca_id) return
    if (activos.some(l => deLote(l) === visto.id)) { toast.error('Está en uso: activa otro programa en esos galpones antes de borrarlo'); return }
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
        {lineas.map(x => (
          <button key={x} role="tab" aria-selected={x === lineaActual} onClick={() => { setLinea(x); setElegido(''); setActivando(false) }}
            className={cn('rounded-2xl border px-5 py-3 text-left transition-colors', x === lineaActual ? 'border-green-700 bg-green-700 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-green-600')}>
            <span className="block text-lg font-semibold leading-tight">{x}</span>
            <span className={cn('block text-xs', x === lineaActual ? 'text-green-100' : 'text-gray-400')}>
              {(n => `${n} ${n === 1 ? 'galpón' : 'galpones'}`)(activos.filter(l => l.linea_genetica === x).length)}
            </span>
          </button>
        ))}
      </div>

      <section className="superficie space-y-4 rounded-3xl p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-gray-900">{visto ? nombrePrograma(visto) : 'Sin programa para esta línea'}</p>
              <p className="text-sm text-gray-500">
                {visto && enUso.has(visto.id)
                  ? <><span className="mr-1.5 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">Activo</span>{galpones.filter(g => deLote(g) === visto.id).map(g => g.nombre).join(', ')}</>
                  : 'Solo de consulta: ningún galpón lo tiene activo.'}
              </p>
            </div>
            {edita && (
              <div className="flex gap-2">
                <Button size="lg" disabled={!visto} onClick={() => { setMarcados(new Set(galpones.map(g => g.id))); setActivando(true) }}>Activar programa</Button>
                <Button size="lg" variant="outline" onClick={() => { setConfigurando(true); setBorrando(false) }}><Ic n="ajustes" /> Configurar</Button>
              </div>
            )}
          </div>

          {opciones.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {opciones.map(p => (
                <button key={p.id} onClick={() => setElegido(p.id)} aria-pressed={p.id === visto?.id}
                  className={cn('rounded-full px-3 py-1.5 text-sm', p.id === visto?.id ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>
                  {nombrePrograma(p)}{enUso.has(p.id) ? ' · activo' : ''}
                </button>
              ))}
            </div>
          )}

          {visto && <VistaPrograma key={`${visto.id}-${version}`} programaId={visto.id} tablaId={tablaId} aqui={aqui} />}
      </section>

      <Dialog open={activando} onOpenChange={setActivando}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Activar {visto ? nombrePrograma(visto) : ''}</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-500">Elige los galpones. Cada galpón tiene un solo programa activo y es el que sugiere el consumo.</p>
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
            <Button onClick={activar} disabled={trabajando}>Activar</Button>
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
                <p>La guía de la línea no se cambia. Haz tu copia para ajustar las fases.</p>
                <Button size="sm" className="mt-2" onClick={copiar} disabled={trabajando}>Personalizar esta guía</Button>
              </div>
            ) : <p className="text-sm text-gray-500">Esta línea no tiene guía: crea tu programa abajo.</p>}
          </section>

          <section className="space-y-2 border-t pt-3">
            <p className="text-sm font-semibold text-gray-700">3. Hacer un programa desde cero</p>
            <div className="flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="Nombre (ej: Programa Los Alisos)" value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} />
              <Button size="sm" variant="outline" onClick={desdeCero} disabled={trabajando}>Crear</Button>
            </div>
          </section>
        </DialogContent>
      </Dialog>
    </div>
  )
}
