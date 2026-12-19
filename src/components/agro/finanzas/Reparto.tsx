'use client'

import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cop } from '@/lib/huevos'
import { cn } from '@/lib/utils'

const ICONOS: Record<string, NombreIcono> = {
  pollitas: 'gallina', pollitos: 'pollo', lechones: 'cerdo', alimento: 'alimento', servicios_publicos: 'gota',
  mano_obra: 'operario', mantenimiento: 'herramienta', sanitario: 'vacuna', equipos: 'ajustes',
  huevo: 'huevo', descarte: 'gallina', pollas: 'gallina', gallinaza: 'hoja', animales: 'ganado',
}
export const iconoDe = (clave: string): NombreIcono => ICONOS[clave] ?? 'caja'

/** La categoría dentro de una tabla: un icono y su nombre, sin etiqueta de color */
export function Categoria({ clave, nombre }: { clave: string; nombre: string }) {
  return (
    <span className="inline-flex items-center gap-2 align-middle whitespace-nowrap text-gray-700">
      <Ic n={iconoDe(clave)} className="size-4 text-gray-400" />
      {nombre}
    </span>
  )
}

/**
 * En qué se reparte la plata: solo lo que tiene movimiento, de mayor a menor,
 * con su barra. Al tocar una fila se filtra la tabla de abajo.
 */
export default function Reparto({ titulo, filas, total, elegida, onElegir, vacio }: {
  titulo: string
  filas: { clave: string; nombre: string; total: number }[]
  total: number
  elegida: string | null
  onElegir: (clave: string | null) => void
  vacio: string
}) {
  const conPlata = filas.filter(f => f.total > 0).sort((a, b) => b.total - a.total)
  const sinPlata = filas.filter(f => f.total <= 0)
  return (
    <section aria-label={titulo} className="superficie entra-en-fila rounded-3xl p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-tinta">{titulo}</h2>
        {elegida && <button type="button" onClick={() => onElegir(null)} className="text-sm font-medium text-monte hover:underline">Ver todo</button>}
      </div>
      {conPlata.length === 0 ? <p className="mt-2 text-sm text-gray-500">{vacio}</p> : (
        <ul className="mt-3 space-y-1">
          {conPlata.map(f => {
            const parte = total > 0 ? (f.total / total) * 100 : 0
            return (
              <li key={f.clave}>
                <button type="button" onClick={() => onElegir(elegida === f.clave ? null : f.clave)} aria-pressed={elegida === f.clave}
                  className={cn('flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors', elegida === f.clave ? 'bg-green-50' : 'hover:bg-gray-50', elegida && elegida !== f.clave && 'opacity-50')}>
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-monte"><Ic n={iconoDe(f.clave)} className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-semibold text-tinta">{f.nombre}</span>
                      <span className="shrink-0 text-sm font-bold text-tinta tabular-nums">{cop(f.total)}</span>
                    </span>
                    <span className="mt-1.5 flex items-center gap-3">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100"><span className="barra-se-llena block h-full rounded-full bg-monte" style={{ width: `${parte}%` }} /></span>
                      <span className="w-12 shrink-0 text-right text-xs text-gray-500 tabular-nums">{parte.toLocaleString('es-CO', { maximumFractionDigits: 1 })} %</span>
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {conPlata.length > 0 && sinPlata.length > 0 && (
        <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-400">Sin movimiento: {sinPlata.map(f => f.nombre).join(' · ')}</p>
      )}
    </section>
  )
}
