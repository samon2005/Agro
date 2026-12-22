'use client'

import { Ic } from '@/components/ui/icon'
import { fijo } from '@/lib/numeros'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'
import type { StockAlimentoAves } from '@/lib/inventario'
import ChipTipoAlimento from './ChipTipoAlimento'
import { sinPrecio } from '@/lib/precioAlimento'

type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']

const NUTRIENTES = [
  { k: 'proteina_bruta_pct', t: 'Proteína', d: 1, u: '%' },
  { k: 'calcio_pct', t: 'Calcio', d: 2, u: '%' },
  { k: 'fosforo_pct', t: 'Fósforo', d: 2, u: '%' },
  { k: 'grasa_pct', t: 'Grasa', d: 1, u: '%' },
  { k: 'energia_metabolizable_kcal', t: 'EM kcal/kg', d: 0, u: '' },
] as const

interface Props {
  tipos: TipoAlimento[]
  stock: StockAlimentoAves[]
  edita: boolean
  verCostos: boolean
  confirmando: string | null
  onEditar: (t: TipoAlimento) => void
  onActivar: (t: TipoAlimento) => void
  onEliminar: (t: TipoAlimento) => void
}

/** El catálogo: una ficha por alimento, con sus nutrientes a la vista */
export default function VistaAlimentos({ tipos, stock, edita, verCostos, confirmando, onEditar, onActivar, onEliminar }: Props) {
  if (tipos.length === 0) {
    return <p className="superficie rounded-3xl p-6 text-sm text-gray-500">{edita ? 'Aún no has registrado ningún alimento. Usa «+ Alimento» arriba.' : 'La finca no tiene alimento registrado. Avisa al Administrador o Zootecnista.'}</p>
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {tipos.map((t, i) => {
        const bodega = stock.find(s => s.tipo_alimento_id === t.id)
        const con = NUTRIENTES.filter(n => t[n.k] != null)
        const boton = 'flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-tinta'
        return (
          <article key={t.id} style={{ animationDelay: `${i * 60}ms` }} className={cn('superficie entra-en-fila flex flex-col rounded-3xl p-5 md:p-6', !t.activo && 'opacity-60')}>
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-monte text-yema-400"><Ic n="alimento" className="size-6" /></span>
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-bold leading-tight text-tinta">{t.nombre}</h2>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <ChipTipoAlimento categoria={t.tipo_alimento_categoria} />
                  {!t.activo && <span className="text-xs text-gray-500">Desactivado</span>}
                  {/* CB-154: sin precio no se queda; quien ve dinero lo completa desde aquí, los demás solo ven la etiqueta */}
                  {t.activo && sinPrecio(t) && (verCostos && edita
                    ? <button type="button" onClick={() => onEditar(t)} title="Completar el precio por bulto para que cuente en Finanzas"
                        className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-200">Falta el precio · completar</button>
                    : <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Falta el precio</span>)}
                </p>
              </div>
              {bodega && (
                <p className="shrink-0 text-right leading-tight">
                  <span className="block font-heading text-2xl font-bold text-tinta tabular-nums">{Math.max(0, bodega.bultos_disponibles).toLocaleString('es-CO', { maximumFractionDigits: 1 })}</span>
                  <span className="text-xs text-gray-500">bultos en bodega</span>
                </p>
              )}
            </div>
            {con.length === 0 ? <p className="mt-4 text-sm text-gray-500">Sin datos de nutrientes.</p> : (
              <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
                {con.map(n => (
                  <div key={n.k} className="flex flex-col-reverse">
                    <dt className="text-xs text-gray-500">{n.t}</dt>
                    <dd className="font-heading text-xl font-bold text-tinta tabular-nums">{fijo(Number(t[n.k]), n.d)}{n.u && <span className="ml-0.5 text-sm font-semibold text-gray-400">{n.u}</span>}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-auto pt-4">
              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <p className="text-sm text-gray-500">
                  Bulto de {Number(t.peso_bulto_kg ?? 40).toLocaleString('es-CO')} kg
                  {verCostos && t.precio_bulto ? <> · <span className="font-semibold text-tinta">{Number(t.precio_bulto).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</span></> : null}
                </p>
                {edita && (
                  <div className="flex items-center gap-1">
                    <button type="button" title="Editar" aria-label={`Editar ${t.nombre}`} className={boton} onClick={() => onEditar(t)}><Ic n="editar" /></button>
                    <button type="button" title={t.activo ? 'Desactivar' : 'Reactivar'} aria-label={`${t.activo ? 'Desactivar' : 'Reactivar'} ${t.nombre}`} className={boton} onClick={() => onActivar(t)}><Ic n={t.activo ? 'prohibido' : 'ciclo'} /></button>
                    <button type="button" aria-label={`Eliminar ${t.nombre}`} onClick={() => onEliminar(t)}
                      className={confirmando === t.id ? 'h-9 rounded-full bg-red-600 px-3 text-xs font-semibold text-white' : cn(boton, 'hover:bg-red-50 hover:text-red-600')}>
                      {confirmando === t.id ? '¿Confirmar?' : <Ic n="borrar" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
