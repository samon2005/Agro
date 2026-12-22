'use client'

import Link from 'next/link'
import { fijo } from '@/lib/numeros'
import { diaMes } from '@/lib/vigenciaConsumo'
import { cn } from '@/lib/utils'
import { Panel, HojaFecha, PorMes } from './PanelAlimento'
import ChipTipoAlimento from './ChipTipoAlimento'

export interface ConsumoActivo {
  id: string
  galpon: string
  alimento: string
  categoria: string | null | undefined
  kg: number
  bultos: number
  gramosAve: number | null
  hasta: string | null
}

export interface ConsumoPasado { fecha: string; ultimo: string; galpon: string; alimento: string; kg: number; hasta: string | null }

const num = (n: number, d = 1) => n.toLocaleString('es-CO', { maximumFractionDigits: d })

/** Lo que come cada galpón hoy y lo que ha comido antes */
export default function VistaConsumos({ activos, historial, hoy }: { activos: ConsumoActivo[]; historial: ConsumoPasado[]; hoy: string }) {
  const total = activos.reduce((s, c) => s + c.kg, 0)
  const mayor = Math.max(1, ...activos.map(c => c.kg))
  return (
    <div className="space-y-4">
      <Panel icono="alimento" titulo="Consumo de hoy" detalle={activos.length ? `${fijo(activos.reduce((s, c) => s + c.bultos, 0), 2)} bultos al día en toda la finca` : undefined}
        cifra={num(total)} unidad="kg al día">
        {activos.length === 0 ? <p className="text-sm text-gray-500">Ningún galpón tiene consumo registrado todavía.</p> : (
          <ul className="divide-y divide-gray-100">
            {activos.map(c => {
              const vencido = c.hasta != null && c.hasta < hoy
              return (
                <li key={c.id}>
                  <Link href={`/aves-ponedoras?lote=${c.id}`} className="-mx-2 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl px-2 py-3 hover:bg-gray-50">
                    <span className="min-w-36 flex-1">
                      <span className="block font-semibold text-tinta">{c.galpon}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-sm text-gray-500">{c.alimento}<ChipTipoAlimento categoria={c.categoria} /></span>
                    </span>
                    <span aria-hidden className="order-last h-2 w-full overflow-hidden rounded-full bg-gray-100 md:order-none md:w-56">
                      <span className="barra-se-llena block h-full rounded-full bg-monte" style={{ width: `${(c.kg / mayor) * 100}%` }} />
                    </span>
                    <span className="w-24 text-right leading-tight">
                      <span className="block font-heading text-xl font-bold text-tinta tabular-nums">{num(c.kg)} <span className="text-sm font-medium text-gray-500">kg</span></span>
                      {c.gramosAve != null && <span className="text-xs text-gray-500">{fijo(c.gramosAve, 1)} g por gallina</span>}
                    </span>
                    <span className={cn('w-28 text-right text-sm', vencido ? 'font-semibold text-red-600' : 'text-gray-500')}>
                      {c.hasta ? (vencido ? `Venció el ${diaMes(c.hasta)}` : `Hasta ${diaMes(c.hasta)}`) : 'Sin fecha'}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Panel icono="reloj" titulo="Historial">
        {historial.length === 0 ? <p className="text-sm text-gray-500">Todavía no hay consumos registrados.</p> : (
          <PorMes filas={historial} clave={(r, i) => `${r.galpon}-${r.fecha}-${i}`} render={r => (
            <>
              <HojaFecha fecha={r.fecha} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-tinta">{r.galpon}</span>
                <span className="block truncate text-sm text-gray-500">{r.alimento} · {r.ultimo !== r.fecha ? `del ${diaMes(r.fecha)} al ${diaMes(r.ultimo)}` : r.hasta ? `rige hasta el ${diaMes(r.hasta)}` : `el ${diaMes(r.fecha)}`}</span>
              </span>
              <span className="shrink-0 text-sm font-bold text-tinta tabular-nums">{num(r.kg)} kg <span className="font-normal text-gray-500">al día</span></span>
            </>
          )} />
        )}
      </Panel>
    </div>
  )
}
