'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { comparativoFinca, plata, type GrupoCompra, type ProductoComparado } from '@/lib/comparacionPrecios'
import { normalizaCategoria } from '@/lib/inventario'
import { Panel } from '@/components/agro/alimento/aves/PanelAlimento'
import { Skeleton } from '@/components/ui/skeleton'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

const GRUPOS: { grupo: GrupoCompra; icono: NombreIcono }[] = [
  { grupo: 'Alimento', icono: 'alimento' },
  { grupo: 'Aves y pollos', icono: 'gallina' },
  { grupo: 'Insumos, vacunas y fármacos', icono: 'vacuna' },
]

const fecha = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const porciento = (n: number) => `${n.toLocaleString('es-CO', { maximumFractionDigits: 1 })} %`

/** Con quién sale más barato cada cosa que la finca ha comprado, sin importar hace cuánto */
export default function PreciosProveedores({ fincaId }: { fincaId: string }) {
  const [datos, setDatos] = useState<{ finca: string; productos: ProductoComparado[] | null } | null>(null)
  useEffect(() => {
    let vigente = true
    comparativoFinca(createClient(), fincaId)
      .then(productos => { if (vigente) setDatos({ finca: fincaId, productos }) })
      .catch(() => { if (vigente) setDatos({ finca: fincaId, productos: null }) })
    return () => { vigente = false }
  }, [fincaId])

  if (datos?.finca !== fincaId) return <Skeleton className="h-64 w-full rounded-3xl" />
  if (!datos.productos) return <p className="superficie rounded-3xl p-6 text-sm text-red-700">No se pudieron leer las compras. Recarga la página.</p>

  const comparables = datos.productos.filter(p => p.precios.length > 1)
  const solos = datos.productos.filter(p => p.precios.length === 1)

  // En general: en cuántas cosas gana cada proveedor frente a los otros (un empate no cuenta)
  const ganadas = new Map<string, { proveedor: string; veces: number; compite: number }>()
  for (const p of comparables) {
    p.precios.forEach((x, i) => {
      const k = normalizaCategoria(x.proveedor)
      const g = ganadas.get(k) ?? { proveedor: x.proveedor, veces: 0, compite: 0 }
      g.compite++
      if (i === 0 && p.precios[1].valor - x.valor > 1e-9) g.veces++
      ganadas.set(k, g)
    })
  }
  const ranking = [...ganadas.values()].filter(g => g.veces > 0).sort((a, b) => b.veces - a.veces || a.compite - b.compite)

  return (
    <div className="space-y-4">
      <Panel icono="precio" titulo="Con quién sale más barato" detalle="Se compara el último precio de cada proveedor, sin importar hace cuánto fue la compra">
        {ranking.length === 0 ? (
          <p className="text-sm text-gray-500">
            {comparables.length > 0 ? 'Por ahora los proveedores cobran lo mismo.' : 'Todavía no hay nada comprado a dos proveedores distintos. Apenas registres la misma cosa con otro proveedor y su precio, aquí sale cuál conviene.'}
          </p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {ranking.map((g, i) => (
              <li key={g.proveedor} className={cn('min-w-48 flex-1 rounded-2xl px-4 py-3', i === 0 ? 'bg-monte text-white' : 'bg-gray-50 text-tinta')}>
                <p className="font-semibold">{g.proveedor}</p>
                <p className={cn('text-sm', i === 0 ? 'text-green-100' : 'text-gray-500')}>El más barato en {g.veces} de {g.compite} {g.compite === 1 ? 'cosa comparada' : 'cosas comparadas'}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {GRUPOS.map(({ grupo, icono }) => {
        const lista = comparables.filter(p => p.grupo === grupo)
        if (lista.length === 0) return null
        return (
          <Panel key={grupo} icono={icono} titulo={grupo}>
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
              {lista.map(p => {
                const barato = p.precios[0], caro = p.precios[p.precios.length - 1]
                const empate = caro.valor - barato.valor < 1e-9
                return (
                  <article key={p.clave}>
                    <h3 className="font-semibold text-tinta">{p.nombre}</h3>
                    <p className="text-xs text-gray-500">{empate ? `Cuestan lo mismo por ${p.base}` : `Con ${barato.proveedor} ahorras ${porciento(((caro.valor - barato.valor) / caro.valor) * 100)} por ${p.base}`}</p>
                    <ul className="mt-2 space-y-1">
                      {p.precios.map(x => {
                        const mejor = !empate && x.valor - barato.valor < 1e-9
                        return (
                          <li key={x.proveedor} className={cn('flex items-center justify-between gap-3 rounded-xl px-3 py-2', mejor ? 'bg-green-50' : 'bg-gray-50')}>
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5 text-sm font-medium text-tinta">{mejor && <Ic n="check" className="size-3.5 shrink-0 text-monte" />}{x.proveedor}</span>
                              <span className="block text-xs text-gray-500">{x.detalle} · {fecha(x.fecha)}</span>
                            </span>
                            <span className="shrink-0 text-right leading-tight">
                              <span className={cn('block font-heading text-lg font-bold tabular-nums', mejor ? 'text-monte' : 'text-tinta')}>{plata(x.valor)}</span>
                              <span className="text-xs text-gray-500">{mejor ? `por ${p.base} · el más barato` : !empate ? `${porciento(((x.valor - barato.valor) / barato.valor) * 100)} más caro` : `por ${p.base}`}</span>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </article>
                )
              })}
            </div>
          </Panel>
        )
      })}

      {solos.length > 0 && (
        <Panel icono="info" titulo="Todavía sin con qué comparar" detalle="Compradas a un solo proveedor">
          <ul className="divide-y divide-gray-100">
            {solos.map(p => (
              <li key={p.clave} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0"><span className="block text-sm font-medium text-tinta">{p.nombre}</span><span className="block text-xs text-gray-500">{p.precios[0].proveedor} · {fecha(p.precios[0].fecha)}</span></span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-tinta">{plata(p.precios[0].valor)} <span className="font-normal text-gray-500">por {p.base}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
