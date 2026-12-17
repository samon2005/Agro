'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Indicador, GrupoIndicadores } from '@/components/ui/indicador'
import { Ic } from '@/components/ui/icon'
import { semanaDelLote } from '@/lib/postura'
import { compararConRango, esperadoDeSemana, semanaDeVida, type EstadoComparacion } from '@/lib/referencias'
import { useReferencia } from '@/lib/useReferencia'
import type { Database } from '@/types/database'
import RegistrarPesajeModal from './RegistrarPesajeModal'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePermisos } from '@/components/agro/RolProvider'
import { hoyLocal } from '@/lib/fechas'
import { sumarDias } from '@/lib/cierreSemanal'
import { dbGenerico } from '@/lib/especiesConfig'
import { programar, type ActividadProgramada } from '@/lib/programadas'
import { obtenerMiembrosFinca, type Operario } from '@/lib/operarios'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type Pesaje = Database['public']['Tables']['pesos_lote_aves']['Row']

const MS_DIA = 24 * 60 * 60 * 1000

function fmtFecha(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

const COLOR_ESTADO: Record<EstadoComparacion, string> = {
  ok: 'text-green-700',
  atento: 'text-amber-600',
  alerta: 'text-red-600',
}

function fmtG(g: number) {
  return `${g.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g`
}

/**
 * Los pesajes del galpón: se pesa una muestra y se lleva el historial, con cuánto
 * ganaron entre un pesaje y el siguiente. En levante es lo que dice si las pollas
 * llegan bien a la postura; en postura alimenta el peso del resumen semanal.
 */
export default function TabPesajes({ loteActual }: { loteActual: LoteAves }) {
  const supabase = createClient()
  const [pesajes, setPesajes] = useState<Pesaje[]>([])
  const [cargando, setCargando] = useState(true)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState<Pesaje | null>(null)
  const [confirmandoBorrar, setConfirmandoBorrar] = useState<string | null>(null)
  const ref = useReferencia(loteActual.referencia_id)
  // CB-33: pesajes programados y cada cuánto se pesa
  const { manejarLotes } = usePermisos()
  const hoy = hoyLocal()
  const cerrado = loteActual.estado === 'finalizado' || loteActual.estado === 'vendido'
  const [programados, setProgramados] = useState<ActividadProgramada[]>([])
  const [frecuencia, setFrecuencia] = useState<number | null>(loteActual.frecuencia_pesaje_dias ?? null)
  const [programando, setProgramando] = useState<{ modo: 'fecha' | 'frecuencia'; fecha: string; cada: string; unidad: 'dias' | 'semanas'; responsable: string } | null>(null)
  // CB-115: el Zootecnista elige quién hace el pesaje, entre las personas del equipo de trabajo
  const [equipo, setEquipo] = useState<Operario[]>([])
  useEffect(() => { obtenerMiembrosFinca(supabase, loteActual.finca_id).then(setEquipo) }, [supabase, loteActual.finca_id])
  const nombreDe = (id: string | null | undefined) => equipo.find(o => o.id === id)?.full_name ?? null
  const [guardandoProg, setGuardandoProg] = useState(false)
  // CB-122: el pesaje programado se edita con el lápiz y se elimina con la papelera
  const [edicion, setEdicion] = useState<{ fecha: string; cada: string; unidad: 'dias' | 'semanas'; responsable: string } | null>(null)
  const [eliminando, setEliminando] = useState<'este' | 'todos' | null>(null)

  const cargarProgramados = useCallback(async () => {
    const { data } = await dbGenerico(supabase).from('actividades_programadas')
      .select('id, finca_id, lote_id, tipo, fecha, veterinario_id, nota, hecha, responsable_id')
      .eq('lote_id', loteActual.id).eq('tipo', 'pesaje').eq('hecha', false).order('fecha')
    setProgramados((data ?? []) as ActividadProgramada[])
  }, [loteActual.id, supabase])

  useEffect(() => {
    cargarProgramados()
    setFrecuencia(loteActual.frecuencia_pesaje_dias ?? null)
  }, [cargarProgramados, loteActual.frecuencia_pesaje_dias])

  /** Al registrar un pesaje: los programados hasta ese día quedan hechos y, con frecuencia, se programa el siguiente */
  async function despuesDeRegistrar(fechaNueva: string | null) {
    await cargar()
    if (!fechaNueva) return
    const db = dbGenerico(supabase)
    await db.from('actividades_programadas').update({ hecha: true })
      .eq('lote_id', loteActual.id).eq('tipo', 'pesaje').eq('hecha', false).lte('fecha', fechaNueva)
    if (frecuencia && !cerrado) {
      const siguiente = sumarDias(fechaNueva, frecuencia)
      const yaEsta = programados.some(p => p.fecha === siguiente)
      if (siguiente >= hoy && !yaEsta) {
        // El siguiente pesaje queda con el mismo responsable del que se acaba de hacer
        await programar(supabase, { finca_id: loteActual.finca_id, lote_id: loteActual.id, tipo: 'pesaje', fecha: siguiente, responsable_id: programados[0]?.responsable_id ?? null })
        toast.success(`Próximo pesaje: ${fmtFecha(siguiente)}`)
      }
    }
    cargarProgramados()
  }

  async function guardarProgramacion() {
    if (!programando) return
    const db = dbGenerico(supabase)
    let fecha = programando.fecha
    let nuevaFrecuencia: number | null = frecuencia
    if (programando.modo === 'frecuencia') {
      const n = Number(programando.cada)
      if (!(Number.isInteger(n) && n > 0)) { toast.error('Cada cuánto va en números enteros, mayor que 0'); return }
      nuevaFrecuencia = programando.unidad === 'semanas' ? n * 7 : n
      // El siguiente sale del último pesaje; sin pesajes, desde hoy
      fecha = sumarDias(pesajes[0]?.fecha ?? hoy, nuevaFrecuencia)
      if (fecha < hoy) fecha = hoy
    }
    if (!fecha) { toast.error('Pon la fecha del pesaje'); return }
    if (!programando.responsable) { toast.error('Elige quién hace el pesaje'); return }
    if (fecha < hoy) { toast.error('La fecha del pesaje no puede estar en el pasado'); return }
    setGuardandoProg(true)
    if (programando.modo === 'frecuencia') {
      const { error } = await supabase.from('lotes_aves').update({ frecuencia_pesaje_dias: nuevaFrecuencia }).eq('id', loteActual.id)
      if (error) { setGuardandoProg(false); toast.error('No se pudo guardar la frecuencia'); return }
      setFrecuencia(nuevaFrecuencia)
    }
    const { error } = programados.some(p => p.fecha === fecha)
      ? { error: null }
      : await programar(supabase, { finca_id: loteActual.finca_id, lote_id: loteActual.id, tipo: 'pesaje', fecha, responsable_id: programando.responsable })
    setGuardandoProg(false)
    if (error) { toast.error('No se pudo programar el pesaje'); return }
    toast.success(`Pesaje programado para el ${fmtFecha(fecha)}: sale en el Calendario y en Mis tareas de ${nombreDe(programando.responsable) ?? 'la persona'}`)
    setProgramando(null)
    cargarProgramados()
  }

  function abrirEdicion() {
    const p = programados[0]
    const enSemanas = !!frecuencia && frecuencia % 7 === 0
    setEdicion({
      fecha: p?.fecha ?? '', responsable: p?.responsable_id ?? '',
      cada: frecuencia ? String(enSemanas ? frecuencia / 7 : frecuencia) : '', unidad: !frecuencia || enSemanas ? 'semanas' : 'dias',
    })
  }

  async function guardarEdicion() {
    if (!edicion) return
    const vieja = programados[0]
    if (!edicion.fecha) { toast.error('Pon la fecha del pesaje'); return }
    if (!edicion.responsable) { toast.error('Elige quién hace el pesaje'); return }
    if (edicion.fecha !== vieja?.fecha && edicion.fecha < hoy) { toast.error('La fecha del pesaje no puede estar en el pasado'); return }
    const n = Number(edicion.cada)
    if (edicion.cada.trim() && !(Number.isInteger(n) && n > 0)) { toast.error('Cada cuánto va en números enteros, mayor que 0'); return }
    const nuevaFrecuencia = edicion.cada.trim() ? (edicion.unidad === 'semanas' ? n * 7 : n) : null
    setGuardandoProg(true)
    const { error: e1 } = await supabase.from('lotes_aves').update({ frecuencia_pesaje_dias: nuevaFrecuencia }).eq('id', loteActual.id)
    // Al cambiar de persona o de fecha, la tarea cambia sola (lo hace la base)
    const { error: e2 } = vieja
      ? await dbGenerico(supabase).from('actividades_programadas').update({ fecha: edicion.fecha, responsable_id: edicion.responsable }).eq('id', vieja.id)
      : await programar(supabase, { finca_id: loteActual.finca_id, lote_id: loteActual.id, tipo: 'pesaje', fecha: edicion.fecha, responsable_id: edicion.responsable })
    setGuardandoProg(false)
    if (e1 || e2) { toast.error('No se pudo guardar el pesaje'); return }
    setFrecuencia(nuevaFrecuencia)
    setEdicion(null)
    toast.success('Pesaje programado actualizado')
    cargarProgramados()
  }

  /** «Solo este» deja la serie: si hay frecuencia, queda programado el que sigue */
  async function eliminarProgramado() {
    const vieja = programados[0]
    const db = dbGenerico(supabase)
    setGuardandoProg(true)
    let error: unknown = null
    if (!frecuencia || eliminando === 'todos') {
      error = (await db.from('actividades_programadas').delete().eq('lote_id', loteActual.id).eq('tipo', 'pesaje').eq('hecha', false)).error
      if (!error && frecuencia) error = (await supabase.from('lotes_aves').update({ frecuencia_pesaje_dias: null }).eq('id', loteActual.id)).error
      if (!error) setFrecuencia(null)
    } else if (vieja) {
      error = (await db.from('actividades_programadas').delete().eq('id', vieja.id)).error
      if (!error && programados.length === 1) {
        let fecha = sumarDias(vieja.fecha, frecuencia)
        while (fecha < hoy) fecha = sumarDias(fecha, frecuencia)
        error = (await programar(supabase, { finca_id: loteActual.finca_id, lote_id: loteActual.id, tipo: 'pesaje', fecha, responsable_id: vieja.responsable_id ?? null })).error
      }
    }
    setGuardandoProg(false)
    if (error) { toast.error('No se pudo eliminar el pesaje'); return }
    setEliminando(null)
    toast.success('Pesaje programado eliminado')
    cargarProgramados()
  }

  const cargar = useCallback(async () => {
    setCargando(true)
    const { data } = await supabase
      .from('pesos_lote_aves')
      .select('*')
      .eq('lote_id', loteActual.id)
      .order('fecha', { ascending: false })
    setPesajes(data ?? [])
    setCargando(false)
  }, [loteActual.id, supabase])

  useEffect(() => { cargar() }, [cargar])

  async function borrar(p: Pesaje) {
    if (confirmandoBorrar !== p.id) { setConfirmandoBorrar(p.id); return }
    setConfirmandoBorrar(null)
    const { error } = await supabase.from('pesos_lote_aves').delete().eq('id', p.id)
    if (error) { toast.error('No se pudo eliminar el pesaje'); return }
    toast.success('Pesaje eliminado')
    cargar()
  }

  // Cada pesaje frente al anterior (la lista viene del más nuevo al más viejo)
  const filas = pesajes.map((p, i) => {
    const anterior = pesajes[i + 1] ?? null
    const promedio = Number(p.peso_promedio_g)
    const dias = anterior
      ? Math.round((new Date(p.fecha + 'T00:00:00').getTime() - new Date(anterior.fecha + 'T00:00:00').getTime()) / MS_DIA)
      : 0
    const ganancia = anterior ? promedio - Number(anterior.peso_promedio_g) : null
    // Lo que la guía de la línea espera para la semana de vida del pesaje
    const vida = semanaDeVida(loteActual.fecha_nacimiento, p.fecha)
    const esperado = esperadoDeSemana(ref, vida)
    const guia = esperado?.pesoAve != null
      ? { vida, medio: esperado.pesoAve, min: esperado.pesoAveMin, max: esperado.pesoAveMax, estado: compararConRango(promedio, esperado.pesoAveMin, esperado.pesoAveMax) }
      : null
    return {
      guia,
      p,
      promedio,
      semana: semanaDelLote(loteActual, p.fecha),
      ganancia,
      gananciaDia: ganancia != null && dias > 0 ? ganancia / dias : null,
      dias,
    }
  })

  const ultimo = filas[0] ?? null
  const enLevante = loteActual.estado === 'preparacion'
  const conGuia = filas.some(f => f.guia)
  const rangoGuia = (g: NonNullable<(typeof filas)[number]['guia']>) =>
    g.min != null && g.max != null && g.min !== g.max
      ? `${g.min.toLocaleString('es-CO')}–${g.max.toLocaleString('es-CO')} g`
      : fmtG(g.medio)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Pesajes</h2>
          <p className="text-sm text-gray-500">
            {enLevante
              ? 'En levante se pesa una muestra cada semana para saber si las pollas llegan con el peso a la postura.'
              : 'El peso de una muestra de aves. El último de cada semana sale en el resumen semanal.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {manejarLotes && !cerrado && (
            <Button variant="outline" onClick={() => setProgramando({ modo: frecuencia ? 'fecha' : 'frecuencia', fecha: '', cada: '7', unidad: 'dias', responsable: '' })}>
              <Ic n="calendario" /> Programar pesaje
            </Button>
          )}
          <Button onClick={() => { setEditando(null); setModalAbierto(true) }}>
            <Ic n="mas" /> Registrar pesaje
          </Button>
        </div>
      </div>

      {(programados.length > 0 || frecuencia) && !cerrado && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
          <Ic n="calendario" />
          {programados.length > 0
            ? <span>Próximo pesaje: <strong>{fmtFecha(programados[0].fecha)}</strong>{programados[0].fecha < hoy ? ' (atrasado)' : ''}{nombreDe(programados[0].responsable_id) ? <> · lo hace <strong>{nombreDe(programados[0].responsable_id)}</strong></> : ' · sin responsable'}</span>
            : <span>Sin pesaje programado</span>}
          {frecuencia && <span className="text-sky-700">· se pesa cada {frecuencia % 7 === 0 ? `${frecuencia / 7} semana${frecuencia === 7 ? '' : 's'}` : `${frecuencia} días`}</span>}
          {manejarLotes && (
            <span className="ml-auto flex gap-1">
              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={abrirEdicion} aria-label="Editar el pesaje programado" title="Editar"><Ic n="editar" /></Button>
              <Button size="sm" variant="ghost" className="h-7 px-2 text-red-600" onClick={() => setEliminando('este')} aria-label="Eliminar el pesaje programado" title="Eliminar"><Ic n="borrar" /></Button>
            </span>
          )}
        </div>
      )}

      {cargando ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}
        </div>
      ) : (
        <GrupoIndicadores>
          <Indicador
            tono="blue"
            icono="bascula"
            etiqueta="Último peso promedio"
            valor={ultimo ? fmtG(ultimo.promedio) : '—'}
            detalle={ultimo
              ? <>
                  {fmtFecha(ultimo.p.fecha)} · semana {ultimo.semana.semana} de {ultimo.semana.etapa}
                  {ultimo.guia && (
                    <span className={`block ${ultimo.guia.estado ? COLOR_ESTADO[ultimo.guia.estado] : ''}`}>
                      Guía semana {ultimo.guia.vida} de vida: {rangoGuia(ultimo.guia)}
                    </span>
                  )}
                </>
              : 'Sin pesajes todavía'}
          />
          <Indicador
            tono={ultimo?.ganancia != null && ultimo.ganancia < 0 ? 'red' : 'green'}
            icono="tendencia"
            etiqueta="Ganancia desde el pesaje anterior"
            valor={ultimo?.ganancia != null ? `${ultimo.ganancia > 0 ? '+' : ''}${fmtG(ultimo.ganancia)}` : '—'}
            detalle={ultimo?.gananciaDia != null
              ? `${ultimo.gananciaDia.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g al día en ${ultimo.dias} día${ultimo.dias === 1 ? '' : 's'}`
              : 'Hace falta un segundo pesaje'}
          />
          <Indicador
            tono="purple"
            icono="grafica"
            etiqueta="Uniformidad"
            valor={ultimo?.p.uniformidad_pct != null ? `${Number(ultimo.p.uniformidad_pct).toLocaleString('es-CO')} %` : '—'}
            detalle={ultimo?.p.uniformidad_pct != null
              ? (Number(ultimo.p.uniformidad_pct) >= 80 ? 'Lote parejo (80 % o más)' : <span className="text-amber-700">Lote disparejo: menos del 80 %</span>)
              : 'Se anota al registrar el pesaje'}
          />
          <Indicador
            tono="gray"
            icono="calendario"
            etiqueta="Pesajes registrados"
            valor={pesajes.length}
            detalle={ultimo ? `${ultimo.p.aves_pesadas.toLocaleString('es-CO')} aves en la última muestra` : '—'}
          />
        </GrupoIndicadores>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-700">Historial de pesajes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {cargando ? (
            <div className="space-y-2 p-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : filas.length === 0 ? (
            <div className="py-10 text-center">
              <p className="mb-2 text-4xl text-gray-300"><Ic n="bascula" /></p>
              <p className="font-medium text-gray-600">Sin pesajes registrados</p>
              <p className="text-sm text-gray-400">Pesa una muestra de aves y registra su peso promedio</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Semana</TableHead>
                    <TableHead className="text-right">Aves pesadas</TableHead>
                    <TableHead className="text-right">Peso promedio</TableHead>
                    {conGuia && <TableHead className="text-right" title="Rango que espera la guía de la línea para esa semana de vida">Guía</TableHead>}
                    <TableHead className="text-right">Mín – máx</TableHead>
                    <TableHead className="text-right">Uniformidad</TableHead>
                    <TableHead className="text-right">Ganancia</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filas.map(f => (
                    <TableRow key={f.p.id}>
                      <TableCell className="py-2 text-sm">
                        {fmtFecha(f.p.fecha)}
                        {f.p.observaciones && <p className="text-xs text-gray-400">{f.p.observaciones}</p>}
                      </TableCell>
                      <TableCell className="py-2 text-sm text-gray-600">
                        {f.semana.semana} <span className="text-xs text-gray-400">· {f.semana.etapa}</span>
                      </TableCell>
                      <TableCell className="py-2 text-right text-sm tabular-nums">{f.p.aves_pesadas.toLocaleString('es-CO')}</TableCell>
                      <TableCell className={`py-2 text-right text-sm font-semibold tabular-nums ${f.guia?.estado ? COLOR_ESTADO[f.guia.estado] : ''}`}>{fmtG(f.promedio)}</TableCell>
                      {conGuia && (
                        <TableCell className="py-2 text-right text-xs text-gray-500 tabular-nums">
                          {f.guia ? <>{rangoGuia(f.guia)}<span className="block text-gray-400">semana {f.guia.vida} de vida</span></> : '—'}
                        </TableCell>
                      )}
                      <TableCell className="py-2 text-right text-sm text-gray-600 tabular-nums">
                        {f.p.peso_minimo_g != null || f.p.peso_maximo_g != null
                          ? `${f.p.peso_minimo_g != null ? Number(f.p.peso_minimo_g).toLocaleString('es-CO') : '—'} – ${f.p.peso_maximo_g != null ? Number(f.p.peso_maximo_g).toLocaleString('es-CO') : '—'}`
                          : '—'}
                      </TableCell>
                      <TableCell className="py-2 text-right text-sm tabular-nums">
                        {f.p.uniformidad_pct != null ? `${Number(f.p.uniformidad_pct).toLocaleString('es-CO')} %` : '—'}
                      </TableCell>
                      <TableCell className={`py-2 text-right text-sm tabular-nums ${f.ganancia != null && f.ganancia < 0 ? 'text-red-600' : 'text-gray-700'}`}>
                        {f.ganancia != null ? `${f.ganancia > 0 ? '+' : ''}${fmtG(f.ganancia)}` : '—'}
                        {f.gananciaDia != null && (
                          <p className="text-xs text-gray-400">{f.gananciaDia.toLocaleString('es-CO', { maximumFractionDigits: 1 })} g/día</p>
                        )}
                      </TableCell>
                      <TableCell className="py-2 text-right whitespace-nowrap">
                        <button
                          onClick={() => { setEditando(f.p); setModalAbierto(true) }}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                          title="Editar"
                        >
                          <Ic n="editar" className="size-4" />
                        </button>
                        <button
                          onClick={() => borrar(f.p)}
                          onBlur={() => setConfirmandoBorrar(null)}
                          className={`rounded-md p-1.5 text-xs ${confirmandoBorrar === f.p.id ? 'bg-red-600 px-2 font-medium text-white' : 'text-gray-400 hover:bg-red-50 hover:text-red-600'}`}
                          title="Eliminar"
                        >
                          {confirmandoBorrar === f.p.id ? '¿Eliminar?' : <Ic n="borrar" className="size-4" />}
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RegistrarPesajeModal
        open={modalAbierto}
        onClose={() => { setModalAbierto(false); setEditando(null) }}
        loteId={loteActual.id}
        fincaId={loteActual.finca_id}
        fechaEntrada={loteActual.fecha_inicio}
        avesActuales={loteActual.aves_actuales}
        pesajeExistente={editando}
        onGuardado={despuesDeRegistrar}
      />

      <Dialog open={edicion != null} onOpenChange={o => !o && !guardandoProg && setEdicion(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle><Ic n="editar" /> Editar pesaje programado</DialogTitle></DialogHeader>
          {edicion && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Fecha *</Label>
                <Input type="date" value={edicion.fecha} onChange={e => setEdicion({ ...edicion, fecha: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Se pesa cada</Label>
                <div className="flex items-center gap-2">
                  <Input type="number" min={1} step={1} className="w-20" value={edicion.cada} placeholder="—" onChange={e => setEdicion({ ...edicion, cada: e.target.value })} />
                  <select value={edicion.unidad} onChange={e => setEdicion({ ...edicion, unidad: e.target.value as 'dias' | 'semanas' })}
                    className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm">
                    <option value="dias">días</option>
                    <option value="semanas">semanas</option>
                  </select>
                </div>
                <p className="text-xs text-gray-500">Déjalo vacío si no se repite.</p>
              </div>
              <div className="space-y-1">
                <Label>¿Quién hace el pesaje? *</Label>
                <Select value={edicion.responsable} onValueChange={v => setEdicion({ ...edicion, responsable: v ?? '' })}
                  items={Object.fromEntries(equipo.map(o => [o.id, o.full_name ?? '']))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Elige a una persona del equipo" /></SelectTrigger>
                  <SelectContent>{equipo.map(o => <SelectItem key={o.id} value={o.id}>{o.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={guardandoProg} onClick={() => setEdicion(null)}>Cancelar</Button>
            <Button disabled={guardandoProg} onClick={guardarEdicion}>{guardandoProg ? 'Guardando...' : 'Guardar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={eliminando != null} onOpenChange={o => !o && !guardandoProg && setEliminando(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>¿Eliminar el pesaje programado?</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-600">Sale de Mis tareas y del Calendario. Los pesajes ya registrados no se tocan.</p>
          {frecuencia && (
            <div className="space-y-2 text-sm">
              {([['este', 'Solo este (queda el siguiente)'], ['todos', 'Este y los siguientes']] as const).map(([v, t]) => (
                <label key={v} className="flex cursor-pointer items-center gap-2">
                  <input type="radio" className="accent-green-700" checked={eliminando === v} onChange={() => setEliminando(v)} /> {t}
                </label>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={guardandoProg} onClick={() => setEliminando(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={guardandoProg} onClick={eliminarProgramado}>{guardandoProg ? 'Eliminando...' : 'Eliminar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={programando != null} onOpenChange={o => !o && !guardandoProg && setProgramando(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle><Ic n="calendario" /> Programar pesaje</DialogTitle></DialogHeader>
          {programando && (
            <div className="space-y-3">
              <div className="inline-flex rounded-lg bg-gray-100 p-1 text-sm">
                {([['fecha', 'Una fecha'], ['frecuencia', 'Cada cuánto']] as const).map(([m, t]) => (
                  <button key={m} type="button" onClick={() => setProgramando(p => p && { ...p, modo: m })}
                    className={`h-8 rounded-md px-3 ${programando.modo === m ? 'bg-white font-medium shadow-sm' : 'text-gray-500'}`}>{t}</button>
                ))}
              </div>
              <div className="space-y-1">
                <Label>¿Quién hace el pesaje? *</Label>
                <Select value={programando.responsable} onValueChange={v => setProgramando(p => p && { ...p, responsable: v ?? '' })}
                  items={Object.fromEntries(equipo.map(o => [o.id, o.full_name ?? '']))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Elige a una persona del equipo" /></SelectTrigger>
                  <SelectContent>{equipo.map(o => <SelectItem key={o.id} value={o.id}>{o.full_name}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-xs text-gray-500">Le sale en Mis tareas el día del pesaje.</p>
              </div>
              {programando.modo === 'fecha' ? (
                <div className="space-y-1">
                  <Label>Fecha *</Label>
                  <Input type="date" min={hoy} value={programando.fecha} onChange={e => setProgramando(p => p && { ...p, fecha: e.target.value })} />
                </div>
              ) : (
                <div className="space-y-1">
                  <Label>Se pesa cada *</Label>
                  <div className="flex items-center gap-2">
                    <Input type="number" min={1} step={1} className="w-20" value={programando.cada} onChange={e => setProgramando(p => p && { ...p, cada: e.target.value })} />
                    <select value={programando.unidad} onChange={e => setProgramando(p => p && { ...p, unidad: e.target.value as 'dias' | 'semanas' })}
                      className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm">
                      <option value="dias">días</option>
                      <option value="semanas">semanas</option>
                    </select>
                  </div>
                  <p className="text-xs text-gray-500">
                    El próximo sale {pesajes[0] ? `del último pesaje (${fmtFecha(pesajes[0].fecha)})` : 'desde hoy'} más la frecuencia. Al registrar cada pesaje se programa el siguiente.
                  </p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={guardandoProg} onClick={() => setProgramando(null)}>Cancelar</Button>
            <Button disabled={guardandoProg} onClick={guardarProgramacion}>{guardandoProg ? 'Guardando...' : 'Programar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
