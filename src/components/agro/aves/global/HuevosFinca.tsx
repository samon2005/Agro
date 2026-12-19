'use client'

import { useState, useEffect } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { Skeleton } from '@/components/ui/skeleton'
import { Panel } from '@/components/agro/alimento/aves/PanelAlimento'
import { TooltipGrafico } from '@/components/ui/graficos/TooltipGrafico'
import { Leyenda } from '@/components/ui/graficos/PanelDatos'
import { BARRA, C, CURSOR_BARRA, EJE, EJE_Y, REJILLA } from '@/components/ui/graficos/paleta'
import type { Database } from '@/types/database'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import NumeroAnimado from '@/components/ui/numero-animado'
import { TAMANOS_HUEVO } from '@/lib/huevos'
import { cargarHuevosFinca, totalTamanos, type HuevosFinca as DatosHuevos } from '@/lib/huevosFinca'
import { cn } from '@/lib/utils'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

interface Props {
  fincaId: string
  lotes: LoteAves[]
}

type Periodo = 'dias' | 'semanas' | 'meses'
const PERIODOS: { id: Periodo; texto: string; cuantos: number }[] = [
  { id: 'dias', texto: 'Días', cuantos: 30 },
  { id: 'semanas', texto: 'Semanas', cuantos: 12 },
  { id: 'meses', texto: 'Meses', cuantos: 12 },
]

const mil = (n: number) => n.toLocaleString('es-CO')
const dia = (f: string) => new Date(f + 'T00:00:00')

/** La fecha con que se agrupa: el día, el lunes de su semana o su mes */
function grupoDe(fecha: string, periodo: Periodo) {
  const d = dia(fecha)
  if (periodo === 'meses') return d.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' })
  if (periodo === 'semanas') d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}

/**
 * El huevo de toda la finca: lo que se puso menos lo que se vendió, por tamaño.
 * Las ventas salen del huevo de la finca, no de un galpón; aquí también se ve
 * cuánto ha puesto cada galpón (sumando los lotes que han pasado por él).
 */
export default function HuevosFinca({ fincaId, lotes }: Props) {
  const [datos, setDatos] = useState<{ clave: string; d: DatosHuevos } | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>('dias')
  const clave = `${fincaId}|${lotes.map(l => l.id).join(',')}`

  useEffect(() => {
    let vigente = true
    cargarHuevosFinca(createClient(), fincaId).then(d => { if (vigente) setDatos({ clave, d }) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  if (!datos || datos.clave !== clave) {
    return <div className="relative -mt-12 space-y-4"><Skeleton className="h-32 w-full rounded-2xl" /><Skeleton className="h-72 w-full rounded-3xl" /></div>
  }
  const { puestos, vendidos, disponible, porGalpon, porDia } = datos.d
  const negativos = TAMANOS_HUEVO.filter(t => disponible[t.key] < 0)
  // Galpones con aves hoy y los que alguna vez pusieron huevo
  const vivos = new Set(lotes.map(l => l.instalacion_id ?? `lote:${l.nombre}`))
  const filas = porGalpon.filter(f => vivos.has(f.clave) || totalTamanos(f.puestos) > 0)
  const totalFinca = totalTamanos(puestos)
  const mayorGalpon = Math.max(1, ...filas.map(f => totalTamanos(f.puestos)))

  const grupos = new Map<string, number>()
  for (const p of porDia) {
    const g = grupoDe(p.fecha, periodo)
    grupos.set(g, (grupos.get(g) ?? 0) + p.huevos)
  }
  const serie = [...grupos].map(([nombre, huevos]) => ({ nombre, huevos })).slice(-PERIODOS.find(p => p.id === periodo)!.cuantos)
  const tamanos = TAMANOS_HUEVO.map(t => ({ nombre: t.label, puestos: puestos[t.key], vendidos: vendidos[t.key] }))

  return (
    <div className="space-y-4">
      <div className="relative -mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <Cifra icono="huevo" etiqueta="Disponibles en la finca" valor={mil(totalTamanos(disponible))} detalle="huevos sin vender" ancha />
        <Cifra icono="tendencia" etiqueta="Puestos" valor={mil(totalFinca)} detalle="desde que hay registro" />
        <Cifra icono="recibo" etiqueta="Vendidos" valor={mil(totalTamanos(vendidos))} detalle="desde que hay registro" />
      </div>

      {negativos.length > 0 && (
        <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <Ic n="alerta" /> Se vendió más huevo {negativos.map(t => t.label).join(', ')} del que está registrado en producción.
          Revisa los días que faltan por registrar.
        </p>
      )}

      <Panel icono="tendencia" titulo="Huevos puestos" detalle="Todos los galpones juntos"
        extra={
          <div className="inline-flex rounded-full bg-gray-100 p-0.5">
            {PERIODOS.map(p => (
              <button key={p.id} type="button" onClick={() => setPeriodo(p.id)} aria-pressed={periodo === p.id}
                className={cn('h-8 rounded-full px-3.5 text-xs font-semibold transition-colors', periodo === p.id ? 'bg-monte text-white' : 'text-gray-500 hover:text-tinta')}>
                {p.texto}
              </button>
            ))}
          </div>
        }>
        {serie.length === 0 ? (
          <p className="text-sm text-gray-500">Cuando registres producción, aquí se ve cuánto huevo sale cada día.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serie} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid {...REJILLA} />
                <XAxis dataKey="nombre" {...EJE} minTickGap={16} />
                <YAxis {...EJE_Y} tickFormatter={v => mil(Number(v))} />
                <Tooltip cursor={CURSOR_BARRA} content={<TooltipGrafico />} />
                <Bar dataKey="huevos" name="Huevos" fill={C.principal} {...BARRA} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel icono="huevo" titulo="Por tamaño" detalle="Lo que hay en bodega es lo puesto menos lo vendido">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tamanos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid {...REJILLA} />
                <XAxis dataKey="nombre" {...EJE} interval={0} />
                <YAxis {...EJE_Y} tickFormatter={v => mil(Number(v))} />
                <Tooltip cursor={CURSOR_BARRA} content={<TooltipGrafico />} />
                <Bar dataKey="puestos" name="Puestos" fill={C.principal} {...BARRA} />
                <Bar dataKey="vendidos" name="Vendidos" fill={C.claro} {...BARRA} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Leyenda items={[{ nombre: 'Puestos', color: C.principal }, { nombre: 'Vendidos', color: C.claro }]} />
          <ul className="mt-4 grid grid-cols-3 gap-2">
            {TAMANOS_HUEVO.map(t => (
              <li key={t.key} className="rounded-2xl bg-gray-50 px-2 py-2.5 text-center">
                <p className="text-xs text-gray-500">{t.label}</p>
                <p className={cn('font-heading text-xl font-bold tabular-nums', disponible[t.key] < 0 ? 'text-red-600' : 'text-tinta')}>{mil(disponible[t.key])}</p>
                <p className="text-[0.6875rem] text-gray-500">en bodega</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel icono="gallina" titulo="Lo que ha puesto cada galpón" detalle="Sumando los lotes que han pasado por él">
          {filas.length === 0 ? (
            <p className="text-sm text-gray-500">No hay galpones con huevo todavía.</p>
          ) : (
            <ul className="space-y-4">
              {filas.map(f => {
                const total = totalTamanos(f.puestos)
                return (
                  <li key={f.clave}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-semibold text-tinta">{f.nombre}</p>
                      <p className="shrink-0 font-heading text-lg font-bold tabular-nums text-tinta">
                        {mil(total)}
                        <span className="ml-2 text-xs font-medium text-gray-500">{totalFinca > 0 ? `${((total / totalFinca) * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })} %` : '—'}</span>
                      </p>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div className="barra-se-llena h-full rounded-full bg-monte" style={{ width: `${(total / mayorGalpon) * 100}%` }} />
                    </div>
                    {total > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        {TAMANOS_HUEVO.filter(t => f.puestos[t.key] > 0).map(t => `${t.label} ${mil(f.puestos[t.key])}`).join(' · ')}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Cifra({ icono, etiqueta, valor, detalle, ancha }: { icono: NombreIcono; etiqueta: string; valor: string; detalle: string; ancha?: boolean }) {
  return (
    <div className={cn('superficie entra-en-fila rounded-2xl p-5', ancha && 'col-span-2 md:col-span-1')}>
      <p className="flex items-center gap-2 text-sm text-gray-500">
        <span className="flex size-9 items-center justify-center rounded-xl bg-green-50 text-monte"><Ic n={icono} className="size-4" /></span>
        {etiqueta}
      </p>
      <p className="mt-3 font-heading text-3xl font-bold tabular-nums text-tinta"><NumeroAnimado texto={valor} /></p>
      <p className="text-xs text-gray-500">{detalle}</p>
    </div>
  )
}
