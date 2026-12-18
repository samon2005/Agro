'use client'

import { useEffect, useMemo, useState } from 'react'
import { SelectorMes } from '@/components/ui/widgets/SelectorMes'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { aFechaLocal, hoyLocal } from '@/lib/fechas'
import { usePermisos, useVerDinero } from '@/components/agro/RolProvider'
import { CATEGORIAS_CALENDARIO, INFO_CATEGORIA, cargarCalendario, ocurreEn, type CategoriaCalendario, type EventoCalendario } from '@/lib/calendario'

const TODOS = '__todos__'
const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const fechaLarga = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
const fechaConAnio = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const fechaCorta = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })

/**
 * El calendario sanitario y del ciclo de la finca: vacunas, tratamientos,
 * retiros, eventos, desinfecciones, pesajes, cambios de alimento, postura,
 * entradas, salidas y vacío sanitario, cada uno con su color. Se ve por mes o
 * como lista de lo que viene.
 */
export default function CalendarioSanitario({ fincaId }: { fincaId: string }) {
  const hoy = hoyLocal()
  const [eventos, setEventos] = useState<{ fincaId: string; lista: EventoCalendario[] } | null>(null)
  const [mes, setMes] = useState(() => hoy.slice(0, 7))
  const [diaSel, setDiaSel] = useState<string>(hoy)
  const [galpon, setGalpon] = useState(TODOS)
  // CB-32: filtro por tipo de actividad (se eligen varios; sin elegir, salen todos)
  const [elegidas, setElegidas] = useState<Set<CategoriaCalendario>>(new Set())
  const [vista, setVista] = useState<'mes' | 'lista'>('mes')
  const [error, setError] = useState(false)
  const { manejarLotes, ve } = usePermisos()
  const verDinero = useVerDinero()
  const verInventario = ve('inventario')

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    // CB-116: antes, si algo fallaba al cargar, quedaba la pantalla en blanco para siempre. Ahora se avisa.
    supabase.auth.getUser()
      .then(({ data }) => cargarCalendario(supabase, fincaId, hoy, { userId: data.user?.id ?? null, manejarLotes, verDinero, verInventario }))
      .then(lista => {
        if (!vigente) return
        setError(false)
        setEventos({ fincaId, lista })
        // Si el mes de hoy no tiene nada, abre en el más cercano que sí tenga
        if (!lista.some(e => e.fecha.slice(0, 7) === hoy.slice(0, 7))) {
          const cerca = lista.find(e => e.fecha >= hoy) ?? lista[lista.length - 1]
          if (cerca) { setMes(cerca.fecha.slice(0, 7)); setDiaSel(cerca.fecha) }
        }
      })
      .catch(() => { if (vigente) setError(true) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fincaId, manejarLotes, verDinero, verInventario])

  const lista = eventos?.fincaId === fincaId ? eventos.lista : null
  const galpones = useMemo(() => [...new Set((lista ?? []).map(e => e.galpon))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), [lista])
  const visibles = (lista ?? []).filter(e => (elegidas.size === 0 || elegidas.has(e.categoria)) && (galpon === TODOS || e.galpon === galpon))

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">No se pudo cargar el calendario. Revisa tu conexión y vuelve a entrar.</p>
  if (!lista) return <Skeleton className="h-96 w-full rounded-2xl" />

  // ── Cuadrícula del mes: de lunes a domingo ──
  const [anio, m] = mes.split('-').map(Number)
  const primero = new Date(anio, m - 1, 1)
  const desplazamiento = (primero.getDay() + 6) % 7
  const diasMes = new Date(anio, m, 0).getDate()
  const celdas: (string | null)[] = [
    ...Array(desplazamiento).fill(null),
    ...Array.from({ length: diasMes }, (_, i) => aFechaLocal(new Date(anio, m - 1, i + 1))),
  ]
  while (celdas.length % 7) celdas.push(null)
  const delDia = visibles.filter(e => ocurreEn(e, diaSel))
  // CB-137: con un filtro puesto, la tarjeta de la derecha lista TODAS las actividades de ese tipo, de cualquier fecha:
  // lo que viene primero (de la más cercana a la más lejana) y después lo ya hecho (de lo más reciente a lo más viejo)
  const completa = elegidas.size > 0
    ? [
        ...visibles.filter(e => (e.hasta ?? e.fecha) >= hoy),
        ...visibles.filter(e => (e.hasta ?? e.fecha) < hoy).reverse(),
      ]
    : []
  const proximos = visibles.filter(e => (e.hasta ?? e.fecha) >= hoy).slice(0, elegidas.size > 0 ? 1000 : 60)
  const delMes = visibles.filter(e => e.fecha.slice(0, 7) === mes || (e.hasta && e.fecha.slice(0, 7) <= mes && e.hasta.slice(0, 7) >= mes))
  const proxima = visibles.find(e => e.fecha > hoy && e.fecha.slice(0, 7) !== mes)
  // Solo las categorías que de verdad hay en este perfil, para no mostrar filtros vacíos
  const categoriasPresentes = new Set((lista ?? []).map(e => e.categoria))

  function alternar(c: CategoriaCalendario) {
    setElegidas(prev => {
      const n = new Set(prev)
      if (n.has(c)) n.delete(c); else n.add(c)
      return n
    })
  }

  const Fila = ({ e }: { e: EventoCalendario }) => (
    <div className="flex items-start gap-2 py-1.5">
      <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', INFO_CATEGORIA[e.categoria].punto)} />
      <div className="min-w-0 text-sm">
        <p className="text-gray-800">
          <span className="font-medium">{e.titulo}</span>
          <span className="text-gray-500"> · {e.galpon}</span>
          {e.programado
            ? <span className="ml-1.5 rounded bg-sky-100 px-1 text-[0.625rem] text-sky-700">programado</span>
            : <span className="ml-1.5 rounded bg-green-100 px-1 text-[0.625rem] text-green-700">hecho</span>}
        </p>
        <p className="text-xs text-gray-500">
          {INFO_CATEGORIA[e.categoria].t}
          {e.hasta ? ` · del ${fechaCorta(e.fecha)} al ${fechaCorta(e.hasta)}` : ''}
          {e.detalle ? ` · ${e.detalle}` : ''}
        </p>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-gray-100 p-1">
          {(['mes', 'lista'] as const).map(v => (
            <button
              key={v} onClick={() => setVista(v)}
              className={cn('h-8 rounded-lg px-3.5 text-sm font-medium', vista === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800')}
            >
              {v === 'mes' ? 'Mes' : 'Lo que viene'}
            </button>
          ))}
        </div>
        <div className="w-56">
          <Select value={galpon} onValueChange={v => setGalpon(v ?? TODOS)} items={{ [TODOS]: 'Todos los galpones', ...Object.fromEntries(galpones.map(g => [g, g])) }}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value={TODOS}>Todos los galpones</SelectItem>
              {galpones.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filtro por tipo de actividad: se eligen uno o varios; sin elegir, salen todos */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-gray-500">Tipo de actividad:</span>
        <button
          onClick={() => setElegidas(new Set())}
          className={cn('rounded-full px-2.5 py-1 text-xs', elegidas.size === 0 ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600')}
        >
          Todas
        </button>
        {CATEGORIAS_CALENDARIO.filter(c => categoriasPresentes.has(c.v) || elegidas.has(c.v)).map(c => {
          const activa = elegidas.has(c.v)
          return (
            <button
              key={c.v} onClick={() => alternar(c.v)} aria-pressed={activa}
              className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs', activa ? cn(c.color, 'ring-1 ring-current') : elegidas.size > 0 ? 'bg-gray-50 text-gray-400' : c.color)}
            >
              <span className={cn('size-2 rounded-full', c.punto)} /> {c.t}
            </button>
          )
        })}
      </div>

      {vista === 'mes' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <Card>
            <CardContent className="p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-56 flex-1"><SelectorMes mes={mes} onCambio={setMes} anioDesde={Number(hoy.slice(0, 4)) - 5} /></div>
                <label className="flex items-center gap-1.5 text-[0.6875rem] text-gray-500">
                  Ir al día
                  <input type="date" value={diaSel} aria-label="Ir a un día"
                    onChange={e => { const f = e.target.value; if (f) { setDiaSel(f); setMes(f.slice(0, 7)) } }}
                    className="h-7 rounded-md border border-gray-200 bg-white px-1.5 text-xs text-gray-800" />
                </label>
              </div>
              {delMes.length === 0 && (
                <p className="mb-2 rounded-lg bg-gray-50 px-3 py-2 text-center text-sm text-gray-500">
                  Sin actividades este mes.
                  {proxima && (
                    <button className="ml-2 font-medium text-green-800 hover:underline" onClick={() => { setMes(proxima.fecha.slice(0, 7)); setDiaSel(proxima.fecha) }}>
                      Ir a la próxima ({fechaCorta(proxima.fecha)})
                    </button>
                  )}
                </p>
              )}
              <div className="grid grid-cols-7 gap-1 text-center text-[0.6875rem] font-medium text-gray-400">
                {DIAS_SEMANA.map(d => <div key={d}>{d}</div>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {celdas.map((f, i) => {
                  if (!f) return <div key={`v${i}`} />
                  const delD = visibles.filter(e => ocurreEn(e, f))
                  return (
                    <button
                      key={f}
                      onClick={() => setDiaSel(f)}
                      className={cn(
                        'flex min-h-20 flex-col items-stretch gap-0.5 rounded-lg border p-1 text-left align-top',
                        f === diaSel ? 'border-green-600 ring-1 ring-green-600' : 'border-gray-100 hover:border-gray-300',
                        f === hoy && 'bg-green-50/60',
                      )}
                    >
                      <span className={cn('text-xs', f === hoy ? 'font-bold text-green-800' : 'text-gray-600')}>{Number(f.slice(8))}</span>
                      {delD.slice(0, 3).map(e => (
                        <span key={e.id} className={cn('truncate rounded px-1 text-[0.625rem] leading-4', INFO_CATEGORIA[e.categoria].color, e.programado && 'opacity-70')}>
                          {e.titulo}
                        </span>
                      ))}
                      {delD.length > 3 && <span className="text-[0.625rem] text-gray-400">+{delD.length - 3} más</span>}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              {completa.length > 0 || elegidas.size > 0 ? (
                <>
                  <p className="mb-1 text-sm font-semibold text-gray-800">
                    {[...elegidas].map(c => INFO_CATEGORIA[c].t).join(' · ')} · {completa.length}
                  </p>
                  {completa.length === 0
                    ? <p className="text-sm text-gray-400">No hay actividades de este tipo.</p>
                    : (
                      <div className="max-h-[32rem] divide-y divide-gray-100 overflow-y-auto">
                        {completa.map(e => (
                          <button key={e.id} type="button" className="block w-full text-left hover:bg-gray-50"
                            onClick={() => { setMes(e.fecha.slice(0, 7)); setDiaSel(e.fecha) }} title="Ir a ese mes">
                            <p className="pt-2 text-xs font-semibold text-gray-500">
                              {fechaConAnio(e.fecha)}{e.hasta ? ` al ${fechaConAnio(e.hasta)}` : ''}
                            </p>
                            <Fila e={e} />
                          </button>
                        ))}
                      </div>
                    )}
                </>
              ) : (
                <>
                  <p className="mb-1 text-sm font-semibold text-gray-800 first-letter:uppercase">{fechaLarga(diaSel)}</p>
                  {delDia.length === 0
                    ? <p className="text-sm text-gray-400">Sin actividades este día.</p>
                    : <div className="divide-y divide-gray-100">{delDia.map(e => <Fila key={e.id} e={e} />)}</div>}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="p-4">
            {proximos.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400"><Ic n="calendario" /> Sin actividades programadas.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {proximos.map((e, i) => (
                  <div key={e.id}>
                    {(i === 0 || proximos[i - 1].fecha !== e.fecha) && (
                      <p className="pt-3 text-xs font-semibold text-gray-500 first-letter:uppercase">{e.fecha < hoy ? 'En curso' : fechaLarga(e.fecha)}</p>
                    )}
                    <Fila e={e} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
