'use client'

import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'
import type { StockAlimentoAves } from '@/lib/inventario'
import { Panel, HojaFecha, PorMes } from './PanelAlimento'
import ChipTipoAlimento from './ChipTipoAlimento'

type Entrada = Database['public']['Tables']['entradas_alimento_aves']['Row']
type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']

export interface Movimiento { fecha: string; concepto: string; detalle: string; entran: number; salen: number; saldo: number }

const num = (n: number, d = 1) => n.toLocaleString('es-CO', { maximumFractionDigits: d })
const pesos = (n: number) => n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const fecha = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })

interface Props {
  tipos: TipoAlimento[]
  stock: (StockAlimentoAves & { kgDia: number })[]
  movimientos: Movimiento[]
  entradas: Entrada[]
  filtro: string
  onFiltro: (v: string) => void
  verCostos: boolean
  confirmando: string | null
  onEditar: (e: Entrada) => void
  onEliminar: (e: Entrada) => void
}

/** La bodega: cuánto queda de cada alimento, qué entró y qué se ha comido */
export default function VistaBodega({ tipos, stock, movimientos, entradas, filtro, onFiltro, verCostos, confirmando, onEditar, onEliminar }: Props) {
  const de = (id: string) => tipos.find(t => t.id === id)
  const chip = (activo: boolean) => cn('shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors', activo ? 'bg-tinta text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:ring-monte')
  const boton = 'flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-tinta'
  return (
    <div className="space-y-4">
      {/* El filtro manda en toda la pestaña: la bodega, el movimiento y las entradas */}
      {tipos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto py-0.5 [scrollbar-width:none]">
          <button type="button" className={chip(filtro === 'todos')} onClick={() => onFiltro('todos')}>Todos</button>
          {tipos.map(t => <button key={t.id} type="button" className={chip(filtro === t.id)} onClick={() => onFiltro(t.id)}>{t.nombre}</button>)}
        </div>
      )}

      {stock.length === 0 ? (
        <p className="superficie rounded-3xl p-6 text-sm text-gray-500">No hay alimento en bodega{filtro !== 'todos' ? ' de este tipo' : ''}. Registra una entrada para empezar.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stock.map((s, i) => {
            const quedan = Math.max(0, s.bultos_disponibles)
            const dias = s.kgDia > 0 && quedan > 0 ? Math.floor((quedan * s.peso_bulto_kg) / s.kgDia) : null
            const sinEntrada = s.bultos_entrados === 0
            const mal = sinEntrada || quedan <= 0 || (dias != null && dias <= 7)
            const parte = s.bultos_entrados > 0 ? Math.min(100, (quedan / s.bultos_entrados) * 100) : 0
            return (
              <article key={s.tipo_alimento_id} style={{ animationDelay: `${i * 60}ms` }} className="superficie entra-en-fila rounded-3xl p-5">
                <h2 className="break-words font-bold text-tinta">{s.nombre}</h2>
                <ChipTipoAlimento categoria={de(s.tipo_alimento_id)?.tipo_alimento_categoria} />
                <p className="mt-3 flex items-baseline gap-2">
                  <span className={cn('font-heading text-4xl font-bold tabular-nums', mal ? 'text-red-600' : 'text-tinta')}>{num(quedan)}</span>
                  <span className="text-sm text-gray-500">bultos{s.bultos_entrados > 0 ? ` de ${num(s.bultos_entrados)} que entraron` : ''}</span>
                </p>
                <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100"><div className={cn('barra-se-llena h-full rounded-full', mal ? 'bg-red-500' : 'bg-monte')} style={{ width: `${parte}%` }} /></div>
                <p className={cn('mt-3 text-sm', mal ? 'font-semibold text-red-600' : 'text-gray-500')}>
                  {sinEntrada ? `Sin entradas: se han comido ${num(s.bultos_consumidos)} bultos sin registrar`
                    : quedan <= 0 ? 'Se acabó: se consumió más de lo que entró'
                      : dias != null ? `Alcanza ${dias} día${dias === 1 ? '' : 's'} a ${num(s.kgDia)} kg/día` : 'Ningún galpón lo está comiendo'}
                </p>
              </article>
            )
          })}
        </div>
      )}

      <Panel icono="caja" titulo="Movimiento de bultos" detalle="Lo que entró y lo que comieron los galpones">
        {movimientos.length === 0 ? <p className="text-sm text-gray-500">Sin movimientos todavía.</p> : (
          <PorMes filas={movimientos} clave={(m, i) => `${m.fecha}-${i}`} render={m => (
            <>
              <HojaFecha fecha={m.fecha} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-tinta">{m.concepto}</span>
                {m.detalle && <span className="block text-xs text-gray-500">{m.detalle}</span>}
              </span>
              <span className="shrink-0 text-right leading-tight">
                <span className={cn('block font-heading text-lg font-bold tabular-nums', m.entran > 0 ? 'text-green-700' : 'text-tinta')}>{m.entran > 0 ? `+${num(m.entran, 2)}` : `−${num(m.salen, 2)}`}</span>
                <span className={cn('text-xs tabular-nums', m.saldo < 0 ? 'font-semibold text-red-600' : 'text-gray-500')}>quedan {num(m.saldo, 2)}</span>
              </span>
            </>
          )} />
        )}
        <p className="mt-3 text-xs text-gray-400">El stock se calcula solo: bultos que entraron menos lo consumido día a día en cada galpón.</p>
      </Panel>

      <Panel icono="recibo" titulo="Entradas de alimento" detalle="Cada entrada queda como costo en Finanzas">
        {entradas.length === 0 ? <p className="text-sm text-gray-500">Sin entradas registradas. Usa «+ Entrada» arriba.</p> : (
          <PorMes filas={entradas} clave={e => e.id} render={e => {
            const tipo = de(e.tipo_alimento_id)
            const precio = e.precio_bulto ?? tipo?.precio_bulto ?? 0
            return (
              <>
                <HojaFecha fecha={e.fecha} />
                <span className="min-w-0 flex-1 max-sm:basis-[calc(100%-4rem)]">
                  <span className="block text-sm font-semibold text-tinta">{tipo?.nombre ?? '—'} · {num(Number(e.cantidad_bultos), 2)} bultos</span>
                  {/* CB-154: la entrada sin costo no entra a Finanzas; quien ve dinero la completa */}
                  {precio <= 0 && (verCostos
                    ? <button type="button" onClick={() => onEditar(e)} title="Completar el costo para que cuente en Finanzas" className="mt-0.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-200">Falta el costo · completar</button>
                    : <span className="mt-0.5 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Falta el costo</span>)}
                  <span className="block text-xs text-gray-500">{[e.proveedor, e.factura && `Factura ${e.factura}`, e.fecha_vencimiento && `vence ${fecha(e.fecha_vencimiento)}`].filter(Boolean).join(' · ') || 'Sin proveedor'}</span>
                </span>
                {verCostos && precio > 0 && (
                  <span className="shrink-0 leading-tight max-sm:ml-15 sm:text-right">
                    <span className="block text-sm font-bold text-tinta tabular-nums">{pesos(Number(e.cantidad_bultos) * precio)}</span>
                    <span className="text-xs text-gray-500">{pesos(precio)} el bulto{e.precio_bulto == null ? ' (catálogo)' : ''}</span>
                  </span>
                )}
                <span className="ml-auto flex shrink-0 items-center">
                  <button type="button" aria-label="Editar entrada" className={boton} onClick={() => onEditar(e)}><Ic n="editar" /></button>
                  <button type="button" aria-label="Eliminar entrada" onClick={() => onEliminar(e)}
                    className={confirmando === e.id ? 'h-9 rounded-full bg-red-600 px-3 text-xs font-semibold text-white' : cn(boton, 'hover:bg-red-50 hover:text-red-600')}>
                    {confirmando === e.id ? '¿Confirmar?' : <Ic n="borrar" />}
                  </button>
                </span>
              </>
            )
          }} />
        )}
      </Panel>
    </div>
  )
}
