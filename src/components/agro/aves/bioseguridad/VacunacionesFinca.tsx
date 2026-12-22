'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { todasLasFilas } from '@/lib/todasLasFilas'
import { avisoCostoVinculado } from '@/lib/eliminarConAviso'
import { compararEsquema, normalizarVacuna, useVacunasFinca } from '@/lib/vacunas'
import { semanaDeVida } from '@/lib/referencias'
import { hoyLocal } from '@/lib/fechas'
import { sumarDias } from '@/lib/cierreSemanal'
import { usePermisos } from '@/components/agro/RolProvider'
import PantallaVacia from '@/components/agro/comun/PantallaVacia'
import { Panel, HojaFecha, PorMes } from '@/components/agro/alimento/aves/PanelAlimento'
import { Anillo } from '@/components/ui/widgets/Medidores'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import RegistrarVacunacionModal from '../sanitario/RegistrarVacunacionModal'
import { EsquemaModal } from '../sanitario/EsquemaVacunacion'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type Vacunacion = Database['public']['Tables']['vacunaciones_aves']['Row']
/** Una vacuna que toca o que se pasó: del esquema, o la dosis siguiente que se programó */
type Pendiente = { lote: LoteAves; vacuna: string; atrasada: boolean; cuando: string; orden: number }

const fecha = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const mil = (n: number) => n.toLocaleString('es-CO')

/**
 * CB-161: las vacunaciones de toda la finca. Arriba, lo atrasado y lo que toca; después, cada galpón con
 * su esquema (se toca una vacuna para registrarla) o el historial por fecha.
 */
export default function VacunacionesFinca({ fincaId, registrando, onCerrar }: {
  fincaId: string
  /** El botón de la cabeza: abre el registro sin galpón ni vacuna elegidos */
  registrando: boolean
  onCerrar: () => void
}) {
  const [supabase] = useState(createClient)
  const { manejarLotes } = usePermisos()
  const { vacunas: esquema, guardada, cargando, recargar } = useVacunasFinca(fincaId)
  const [datos, setDatos] = useState<{ lotes: LoteAves[]; vacunaciones: Vacunacion[] } | null>(null)
  const [vista, setVista] = useState<'galpon' | 'fecha'>('galpon')
  const [filtro, setFiltro] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)
  const [nueva, setNueva] = useState<{ loteId: string; vacuna: string } | null>(null)
  const [editando, setEditando] = useState<Vacunacion | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [verEsquema, setVerEsquema] = useState(false)

  const cargar = useCallback(async () => {
    const [l, v] = await Promise.all([
      supabase.from('lotes_aves').select('*').eq('finca_id', fincaId).order('nombre'),
      todasLasFilas((d, h) => supabase.from('vacunaciones_aves').select('*').eq('finca_id', fincaId).order('id').range(d, h)),
    ])
    if (l.error) toast.error('No se pudieron cargar las vacunaciones')
    setDatos({
      lotes: l.data ?? [],
      vacunaciones: [...(v.data ?? [])].sort((a, b) => b.fecha_aplicacion.localeCompare(a.fecha_aplicacion)),
    })
  }, [supabase, fincaId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar() }, [cargar])

  if (!datos || cargando) return <div className="space-y-3">{[0, 1].map(i => <Skeleton key={i} className="h-40 w-full rounded-3xl" />)}</div>

  const hoy = hoyLocal()
  const conAves = datos.lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido' && l.aves_actuales > 0)
  const deLote = (id: string) => datos.vacunaciones.filter(v => v.lote_id === id)
  const nombreLote = (id: string) => datos.lotes.find(l => l.id === id)?.nombre ?? 'Galpón'
  const galpones = conAves.map(lote => ({ lote, hechas: deLote(lote.id), esquema: compararEsquema(esquema, deLote(lote.id), lote, hoy) }))

  const pendientes: Pendiente[] = galpones.flatMap(({ lote, hechas, esquema: e }) => {
    const delEsquema = e.filas.filter(f => f.estado === 'atrasada' || f.estado === 'toca')
      .map(f => ({ lote, vacuna: f.nombre, atrasada: f.estado === 'atrasada', cuando: f.estado === 'atrasada' ? `Era en la semana ${f.semana_vida}` : 'Toca esta semana', orden: f.estado === 'atrasada' ? 0 : 1 }))
    // La dosis siguiente que se programó y todavía no se ha puesto
    const siguientes = hechas.filter(v => v.proxima_dosis && v.proxima_dosis <= sumarDias(hoy, 7)
      && !hechas.some(o => o.fecha_aplicacion > v.fecha_aplicacion && normalizarVacuna(o.vacuna) === normalizarVacuna(v.vacuna)))
      .map(v => ({ lote, vacuna: v.vacuna, atrasada: v.proxima_dosis! < hoy, cuando: `Dosis siguiente: ${fecha(v.proxima_dosis!)}`, orden: v.proxima_dosis! < hoy ? 0 : 1 }))
    return [...delEsquema, ...siguientes]
  }).sort((a, b) => a.orden - b.orden || a.lote.nombre.localeCompare(b.lote.nombre))
  const ordenVacuna = (n: string) => { const i = esquema.findIndex(v => normalizarVacuna(v.nombre) === normalizarVacuna(n)); return i < 0 ? 999 : i }
  const atrasadas = pendientes.filter(p => p.atrasada).length

  async function eliminar(v: Vacunacion) {
    if (confirmando !== v.id) {
      setConfirmando(v.id)
      const aviso = await avisoCostoVinculado(supabase, 'vacunacion_id', v.id)
      if (aviso) toast.warning(aviso)
      return
    }
    setConfirmando(null)
    const { error } = await supabase.from('vacunaciones_aves').delete().eq('id', v.id)
    if (error) { toast.error('No se pudo eliminar la vacunación'); return }
    toast.success(v.inventario_id ? 'Vacunación eliminada: las dosis volvieron al Inventario' : 'Vacunación eliminada')
    cargar()
  }

  const renglon = (v: Vacunacion, conGalpon: boolean) => (
    <>
      <HojaFecha fecha={v.fecha_aplicacion} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold text-tinta">{v.vacuna}{conGalpon && <span className="font-normal text-gray-500"> · {nombreLote(v.lote_id)}</span>}</p>
        <p className="text-xs text-gray-500">
          {[v.numero_aves != null && `${mil(v.numero_aves)} aves`, v.via_administracion, v.lote_vacuna && `Lote ${v.lote_vacuna}`, v.veterinario].filter(Boolean).join(' · ') || 'Sin más datos'}
        </p>
        {v.proxima_dosis && <p className="text-xs text-gray-500">Próxima vacunación: {fecha(v.proxima_dosis)}</p>}
      </div>
      <div className="ml-auto flex shrink-0 gap-1">
        <Button size="sm" variant="ghost" aria-label={`Editar ${v.vacuna}`} onClick={() => setEditando(v)}><Ic n="editar" /></Button>
        <Button size="sm" variant="ghost" aria-label={`Eliminar ${v.vacuna}`} onBlur={() => setConfirmando(null)} onClick={() => eliminar(v)}
          className={confirmando === v.id ? 'bg-red-600 text-white hover:bg-red-700 hover:text-white' : 'text-red-600'}>
          {confirmando === v.id ? '¿Eliminar?' : <Ic n="borrar" />}
        </Button>
      </div>
    </>
  )

  const historial = filtro ? deLote(filtro) : datos.vacunaciones
  const conHistorial = datos.lotes.filter(l => datos.vacunaciones.some(v => v.lote_id === l.id))
  const formulario = registrando || nueva != null || editando != null
  const loteEditado = editando ? datos.lotes.find(l => l.id === editando.lote_id) : null

  return (
    <div className="space-y-5">
      {pendientes.length > 0 && (
        <Panel icono="alerta" titulo="Por Vacunar" info="Toca un galpón para registrarle esa vacuna." cifra={mil(pendientes.length)} unidad={atrasadas > 0 ? `${atrasadas} ${atrasadas === 1 ? 'atrasada' : 'atrasadas'}` : 'para estos días'}>
          <ul className="divide-y divide-gray-100">
            {[...new Set(pendientes.map(p => p.vacuna))].sort((a, b) => ordenVacuna(a) - ordenVacuna(b)).map(vacuna => (
              <li key={vacuna} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                <p className="font-semibold text-tinta sm:w-56 sm:shrink-0">{vacuna}</p>
                <div className="flex flex-wrap gap-2">
                  {pendientes.filter(p => p.vacuna === vacuna).map((p, i) => (
                    <button key={`${p.lote.id}-${i}`} type="button" title={`Registrar ${vacuna} en ${p.lote.nombre}`} onClick={() => setNueva({ loteId: p.lote.id, vacuna })}
                      className={cn('rounded-xl border px-3 py-1.5 text-left transition-colors', p.atrasada ? 'border-red-200 bg-red-50 hover:border-red-500' : 'border-amber-300 bg-amber-50 hover:border-amber-500')}>
                      <span className="block text-sm font-semibold leading-tight text-tinta">{p.lote.nombre}</span>
                      <span className={cn('block text-xs', p.atrasada ? 'text-red-700' : 'text-amber-800')}>{p.cuando}</span>
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full bg-gray-100 p-1 text-sm font-semibold">
          {([['galpon', 'Por Galpón'], ['fecha', 'Por Fecha']] as const).map(([id, t]) => (
            <button key={id} type="button" aria-pressed={vista === id} onClick={() => setVista(id)}
              className={cn('rounded-full px-4 py-1.5 transition-colors', vista === id ? 'bg-white text-tinta shadow-sm' : 'text-gray-500 hover:text-tinta')}>{t}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
        {!esquema.some(v => v.en_esquema) && <p className="text-sm text-gray-500">La finca todavía no tiene esquema de vacunación.</p>}
        <Button size="sm" variant="outline" onClick={() => setVerEsquema(true)}>
          <Ic n="diario" /> {!manejarLotes ? 'Ver Esquema' : esquema.some(v => v.en_esquema) ? 'Editar Esquema' : 'Definir Esquema'}
        </Button>
        </div>
      </div>

      {vista === 'galpon' ? (
        galpones.length === 0 ? <PantallaVacia corta icono="vacuna" titulo="No hay galpones con aves" /> : (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {galpones.map(({ lote, hechas, esquema: e }) => {
              const semana = semanaDeVida(lote.fecha_nacimiento, hoy)
              const hayAtraso = e.filas.some(f => f.estado === 'atrasada')
              return (
                <section key={lote.id} aria-label={lote.nombre} className="superficie rounded-3xl p-5">
                  <div className="flex items-center gap-4">
                    {e.total > 0 && <Anillo pct={e.aplicadas / e.total * 100} centro={`${e.aplicadas}/${e.total}`} tamano={64} grosor={7} estado={hayAtraso ? 'mal' : 'normal'} />}
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-bold text-tinta">{lote.nombre}</h2>
                      <p className="text-sm text-gray-500">{[`${mil(lote.aves_actuales)} aves`, semana != null && `semana ${semana}`, lote.linea_genetica].filter(Boolean).join(' · ')}</p>
                    </div>
                    <Button size="sm" onClick={() => setNueva({ loteId: lote.id, vacuna: '' })}>Vacunar</Button>
                  </div>
                  {e.total > 0 && (
                    <ul className="mt-4 space-y-1">
                      {e.filas.map(f => (
                        <li key={f.nombre}>
                          <button type="button" disabled={f.estado === 'aplicada'} onClick={() => setNueva({ loteId: lote.id, vacuna: f.nombre })}
                            title={f.estado === 'aplicada' ? undefined : `Registrar ${f.nombre}`}
                            className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm enabled:hover:bg-gray-50">
                            <span aria-hidden className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-bold',
                              f.estado === 'aplicada' ? 'bg-monte text-white' : f.estado === 'atrasada' ? 'bg-red-600 text-white' : f.estado === 'toca' ? 'bg-yema-400 text-tinta' : 'border-2 border-gray-200')}>
                              {f.estado === 'aplicada' ? '✓' : f.estado === 'pendiente' ? '' : '!'}
                            </span>
                            <span className="min-w-0 flex-1 font-medium text-tinta">{f.nombre}</span>
                            <span className={cn('text-xs', f.estado === 'atrasada' ? 'font-semibold text-red-700' : f.estado === 'toca' ? 'font-semibold text-amber-800' : 'text-gray-500')}>
                              {f.estado === 'aplicada' ? `${fecha(f.fecha!)}${f.alLlegar ? ' · al llegar' : ''}`
                                : f.estado === 'atrasada' ? `Atrasada · semana ${f.semana_vida}`
                                : f.estado === 'toca' ? 'Toca ahora' : f.semana_vida != null ? `Semana ${f.semana_vida}` : 'Pendiente'}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {e.sinClasificar.length > 0 && <p className="mt-2 px-2 text-xs text-gray-500">Fuera de la lista de la finca: {e.sinClasificar.join(', ')}</p>}
                  {hechas.length > 0 && (
                    <>
                      <button type="button" aria-expanded={abierto === lote.id} onClick={() => setAbierto(abierto === lote.id ? null : lote.id)}
                        className="mt-3 text-sm font-semibold text-monte hover:underline">
                        {abierto === lote.id ? 'Ocultar Registros' : `Ver Registros (${hechas.length})`}
                      </button>
                      {abierto === lote.id && (
                        <ul className="mt-2 max-h-80 overflow-y-auto">
                          {hechas.map(v => <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 py-2.5">{renglon(v, false)}</li>)}
                        </ul>
                      )}
                    </>
                  )}
                </section>
              )
            })}
          </div>
        )
      ) : datos.vacunaciones.length === 0 ? <PantallaVacia corta icono="vacuna" titulo="Sin vacunaciones registradas" /> : (
        <Panel icono="calendario" titulo="Historial" cifra={mil(historial.length)} unidad={historial.length === 1 ? 'vacunación' : 'vacunaciones'}>
          {conHistorial.length > 1 && (
            <select aria-label="Galpón" value={filtro} onChange={e => setFiltro(e.target.value)} className="mb-3 h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm">
              <option value="">Todos los galpones</option>
              {conHistorial.map(l => <option key={l.id} value={l.id}>{l.nombre}{conAves.includes(l) ? '' : ` (lote anterior, ${fecha(l.fecha_inicio)})`}</option>)}
            </select>
          )}
          <PorMes filas={historial.map(v => ({ ...v, fecha: v.fecha_aplicacion }))} clave={v => v.id} render={v => renglon(v, true)} />
        </Panel>
      )}

      {formulario && (
        <RegistrarVacunacionModal
          open
          onClose={() => { setNueva(null); setEditando(null); onCerrar() }}
          loteId={editando?.lote_id ?? nueva?.loteId ?? (conAves.length === 1 ? conAves[0].id : '')}
          fincaId={fincaId}
          avesActuales={loteEditado?.aves_actuales}
          galpones={editando ? undefined : conAves}
          vacunacionExistente={editando}
          vacunaInicial={nueva?.vacuna ?? ''}
          puedeAgregar={manejarLotes}
          onCreated={cargar}
        />
      )}
      {verEsquema && <EsquemaModal fincaId={fincaId} vacunas={esquema} guardada={guardada} soloLectura={!manejarLotes} onClose={() => setVerEsquema(false)} onGuardado={recargar} />}
    </div>
  )
}
