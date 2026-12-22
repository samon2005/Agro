'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Ic } from '@/components/ui/icon'
import { hoyLocal } from '@/lib/fechas'
import { lunesDe, sumarDias } from '@/lib/cierreSemanal'
import { expandirTurnos, type TurnoD } from '@/lib/desempeno'
import { cn } from '@/lib/utils'

type Tarea = { fecha: string; estado: string; completada_en: string | null }
type Pago = { id: string; fecha: string; desde: string; hasta: string; monto: number; completo: boolean }

const SEMANAS = 8
const fechaLocal = (iso: string) => new Date(iso).toLocaleDateString('en-CA')
const fecha = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const cop = (n: number) => n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

/** El progreso de la persona en los últimos 30 días y los pagos que le han anotado */
export default function MiDesempeno({ fincaId, userId, deOtro = false }: { fincaId: string; userId: string; deOtro?: boolean }) {
  const [datos, setDatos] = useState<{ tareas: Tarea[]; turnos: TurnoD[]; pagos: Pago[] } | null>(null)
  const hoy = hoyLocal()

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    const desde = sumarDias(lunesDe(hoyLocal()), -7 * (SEMANAS - 1))
    Promise.all([
      supabase.from('tareas_operarios').select('fecha, estado, completada_en').eq('finca_id', fincaId).eq('operario_id', userId).gte('fecha', desde).lte('fecha', hoyLocal()),
      supabase.from('turnos_operarios').select('operario_id, fecha, hora_inicio, hora_fin, dias_semana, hasta').eq('finca_id', fincaId).eq('operario_id', userId),
      supabase.from('pagos_nomina' as never).select('id, fecha, desde, hasta, monto, completo').eq('finca_id', fincaId).eq('perfil_id', userId).order('fecha', { ascending: false }).limit(24),
    ]).then(([t, u, p]) => {
      if (vigente) setDatos({ tareas: (t.data ?? []) as Tarea[], turnos: (u.data ?? []) as TurnoD[], pagos: (p.data ?? []) as unknown as Pago[] })
    })
    return () => { vigente = false }
  }, [fincaId, userId])

  if (!datos) return null

  const hace30 = sumarDias(hoy, -29)
  const periodo = datos.tareas.filter(t => t.fecha >= hace30)
  const hechas = periodo.filter(t => t.estado === 'completada')
  const aTiempo = hechas.filter(t => t.completada_en && fechaLocal(t.completada_en) <= t.fecha)
  const turnos = expandirTurnos(datos.turnos, hace30, hoy).length
  const pctHechas = periodo.length ? Math.round((hechas.length / periodo.length) * 100) : null
  const pctPuntual = hechas.length ? Math.round((aTiempo.length / hechas.length) * 100) : null
  // Estrellas: mitad por cumplir las tareas y mitad por hacerlas a tiempo
  const estrellas = pctHechas == null ? null : Math.round(((pctHechas + (pctPuntual ?? 0)) / 200) * 5 * 2) / 2

  const semanas = Array.from({ length: SEMANAS }, (_, i) => {
    const lunes = sumarDias(lunesDe(hoy), -7 * (SEMANAS - 1 - i))
    const fin = sumarDias(lunes, 6)
    const de = datos.tareas.filter(t => t.fecha >= lunes && t.fecha <= fin)
    return { lunes, total: de.length, hechas: de.filter(t => t.estado === 'completada').length }
  })

  const cifra = (etiqueta: string, valor: string, detalle: string) => (
    <div className="rounded-2xl border bg-white p-4">
      <p className="text-xs text-gray-500">{etiqueta}</p>
      <p className="text-3xl font-bold tabular-nums text-gray-900">{valor}</p>
      <p className="text-xs text-gray-400">{detalle}</p>
    </div>
  )

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-gray-700"><Ic n="meta" /> {deOtro ? 'Progreso' : 'Mi progreso'} · últimos 30 días</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3" aria-label={estrellas == null ? 'Sin tareas todavía' : `${estrellas} de 5 estrellas`}>
            <span className="relative text-4xl leading-none tracking-wide text-gray-200">
              ★★★★★
              <span className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-amber-400" style={{ width: `${((estrellas ?? 0) / 5) * 100}%` }}>★★★★★</span>
            </span>
            <span className="text-sm text-gray-500">{estrellas == null ? 'Aún no hay tareas para calificar' : `${estrellas.toLocaleString('es-CO')} de 5`}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {cifra('Tareas cumplidas', pctHechas == null ? '—' : `${pctHechas} %`, `${hechas.length} de ${periodo.length}`)}
            {cifra('Puntualidad', pctPuntual == null ? '—' : `${pctPuntual} %`, `${aTiempo.length} hechas el día que tocaba`)}
            {cifra('Turnos', String(turnos), 'programados en el periodo')}
          </div>
          <div>
            <p className="mb-2 text-xs text-gray-500">Tareas hechas por semana</p>
            <div className="flex h-28 items-end gap-2">
              {semanas.map(s => (
                <div key={s.lunes} className="flex flex-1 flex-col items-center gap-1" title={`Semana del ${fecha(s.lunes)}: ${s.hechas} de ${s.total}`}>
                  <span className="text-[10px] tabular-nums text-gray-500">{s.total ? `${s.hechas}/${s.total}` : ''}</span>
                  <div className="flex h-20 w-full items-end overflow-hidden rounded-md bg-gray-100">
                    <div className={cn('w-full', s.total && s.hechas === s.total ? 'bg-green-600' : 'bg-green-400')} style={{ height: `${s.total ? (s.hechas / s.total) * 100 : 0}%` }} />
                  </div>
                  <span className="text-[10px] text-gray-400">{s.lunes.slice(8)}/{s.lunes.slice(5, 7)}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-gray-700">{deOtro ? 'Historial de nómina' : 'Historial de mi nómina'}</CardTitle></CardHeader>
        <CardContent>
          {datos.pagos.length === 0 ? <p className="text-sm text-gray-400">Todavía no hay pagos anotados.</p> : (
            <ul className="divide-y divide-gray-100">
              {datos.pagos.map(p => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span><span className="font-medium text-gray-900">{fecha(p.fecha)}</span> <span className="text-gray-500">· del {fecha(p.desde)} al {fecha(p.hasta)}</span></span>
                  <span className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{cop(Number(p.monto))}</span>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs', p.completo ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800')}>{p.completo ? 'Completo' : 'Abono'}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
