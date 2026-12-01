'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Indicador, GrupoIndicadores } from '@/components/ui/indicador'
import { Ic } from '@/components/ui/icon'
import { cop } from '@/lib/huevos'
import { CATEGORIA_AVES, type ResultadoCostos, type DatosCostosLote } from '@/lib/costoHuevo'
import { rentabilidadLevante, type VentaLote } from '@/lib/rentabilidadLevante'
import type { FilaSemana } from '@/lib/resumenSemanal'
import type { MetasLote } from '@/lib/registroAves'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

const pesos = (v: number) => cop(Math.round(v))
const fechaCorta = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })

/**
 * Rentabilidad de un galpón de solo levante: cuánto cuesta levantar cada polla
 * y cuánto deja venderla. Sin huevo ni punto de equilibrio de postura.
 */
export default function RentabilidadLevante({ lote, filas, costos, datos }: {
  lote: LoteAves
  filas: FilaSemana[]
  costos: ResultadoCostos
  datos: DatosCostosLote
}) {
  const [ventas, setVentas] = useState<{ lote: string; lista: VentaLote[] } | null>(null)

  useEffect(() => {
    let vigente = true
    createClient().from('ventas_aves_lote').select('tipo, cantidad, total').eq('lote_id', lote.id)
      .then(({ data }) => { if (vigente) setVentas({ lote: lote.id, lista: (data ?? []).map(v => ({ tipo: v.tipo, cantidad: Number(v.cantidad), total: Number(v.total) })) }) })
    return () => { vigente = false }
  }, [lote.id])

  const metas = (lote.metas_lote ?? {}) as MetasLote
  const r = rentabilidadLevante({
    semanas: costos.semanas,
    saldoAves: new Map(filas.map(f => [f.clave, f.saldoAves])),
    compraAves: datos.costosLote.filter(c => c.categoria === CATEGORIA_AVES).reduce((s, c) => s + Number(c.monto), 0),
    avesVivas: lote.aves_actuales,
    ventas: ventas?.lote === lote.id ? ventas.lista : [],
    precioMeta: metas.precioVenta ?? null,
  })
  const kgSinPrecio = costos.semanas.reduce((s, x) => s + x.kgSinPrecio, 0)
  const visibles = [...r.semanas].reverse()

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-800">Rentabilidad del levante</h2>
        <p className="text-sm text-gray-500">
          Lo que cuesta levantar cada polla (compra, alimento, sanidad, mano de obra y gastos de la finca) contra lo que pagan por ella.
        </p>
      </div>

      {(kgSinPrecio > 0 || r.precioPorPolla == null) && (
        <div className="space-y-1">
          {kgSinPrecio > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <Ic n="aviso" /> {kgSinPrecio.toLocaleString('es-CO', { maximumFractionDigits: 1 })} kg de alimento no tienen precio: registra el precio del bulto en sus entradas (Inventario).
            </p>
          )}
          {r.precioPorPolla == null && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <Ic n="aviso" /> Todavía no hay ventas ni precio esperado: pon el precio de venta por ave en las metas del lote (Configurar galpón) para ver la ganancia.
            </p>
          )}
        </div>
      )}

      <GrupoIndicadores>
        <Indicador tono="purple" icono="recibo" etiqueta="Lo invertido"
          valor={pesos(r.invertido)}
          detalle={`Compra de las aves: ${pesos(r.compraAves)} · lo demás, del levante`} />
        <Indicador tono="orange" icono="gallina" etiqueta="Costo por polla"
          valor={r.costoPorPolla != null ? pesos(r.costoPorPolla) : '—'}
          detalle={`${(r.avesVivas + r.avesVendidas).toLocaleString('es-CO')} aves para vender · las muertas suben el costo de las que quedan`} />
        <Indicador tono="green" icono="precio" etiqueta="Precio por polla"
          valor={r.precioPorPolla != null ? pesos(r.precioPorPolla) : '—'}
          detalle={r.avesVendidas > 0 ? `Promedio de ${r.avesVendidas.toLocaleString('es-CO')} vendidas` : r.precioEsDeMeta ? 'El esperado en las metas del lote' : 'Sin ventas todavía'} />
        <Indicador tono={r.gananciaPorPolla != null && r.gananciaPorPolla < 0 ? 'red' : 'blue'} icono="dinero" etiqueta="Ganancia por polla"
          valor={r.gananciaPorPolla != null ? pesos(r.gananciaPorPolla) : '—'}
          detalle={r.gananciaEsperada != null
            ? <span className={r.gananciaEsperada >= 0 ? 'text-green-700' : 'text-red-700'}>
                {r.avesVivas > 0 ? `Al vender las ${r.avesVivas.toLocaleString('es-CO')} que quedan: ${pesos(r.gananciaEsperada)}` : `Ganancia del lote: ${pesos(r.gananciaEsperada)}`}
              </span>
            : 'Con el precio de venta'} />
      </GrupoIndicadores>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-700">Costo semana a semana</CardTitle>
          <p className="text-xs text-gray-400">Lo que se va invirtiendo y lo que va costando cada ave viva. Mientras falten días para la venta, el costo sigue subiendo.</p>
        </CardHeader>
        <CardContent className="p-0">
          {visibles.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-400">El lote todavía no tiene semanas</p>
          ) : (
            <div className="max-h-[28rem] overflow-auto">
              <table className="w-full border-collapse text-xs tabular-nums">
                <thead className="sticky top-0 bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-2.5 py-2 text-left font-medium">Semana</th>
                    <th className="px-2 py-2 text-right font-medium">Alimento</th>
                    <th className="px-2 py-2 text-right font-medium">Sanidad y otros</th>
                    <th className="px-2 py-2 text-right font-medium">De la semana</th>
                    <th className="px-2 py-2 text-right font-medium">Invertido</th>
                    <th className="px-2 py-2 text-right font-medium">Costo por ave</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map(s => (
                    <tr key={s.clave} className="border-t border-gray-100">
                      <td className="px-2.5 py-1.5">L{s.semana} <span className="text-gray-400">{fechaCorta(s.desde)}</span></td>
                      <td className="px-2 py-1.5 text-right">{pesos(s.alimento)}</td>
                      <td className="px-2 py-1.5 text-right">{pesos(s.otros)}</td>
                      <td className="px-2 py-1.5 text-right">{pesos(s.total)}</td>
                      <td className="px-2 py-1.5 text-right font-medium">{pesos(s.acumulado)}</td>
                      <td className="px-2 py-1.5 text-right">{s.costoPorAve != null ? pesos(s.costoPorAve) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
