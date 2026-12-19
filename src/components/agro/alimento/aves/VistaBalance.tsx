'use client'

import { Ic } from '@/components/ui/icon'
import { fijo } from '@/lib/numeros'
import { cn } from '@/lib/utils'
import { Panel } from './PanelAlimento'

export interface FilaBalance { clave: string; nombre: string; mantenimiento: number; produccion: number; consumo: number | null }

/** Lo que el ave necesita de cada nutriente frente a lo que comió hoy */
export default function VistaBalance({ filas, alimento, vigencia }: { filas: FilaBalance[]; alimento: string | null; vigencia: string | null }) {
  return (
    <Panel icono="bascula" titulo="Balance del día" detalle={alimento ? `Comiendo ${alimento}, gramos por ave` : 'Sin alimento registrado en este galpón'}>
      <ul className="divide-y divide-gray-100">
        {filas.map(f => {
          const total = f.mantenimiento + f.produccion
          const dif = f.consumo != null ? f.consumo - total : null
          const bien = dif != null && dif >= 0
          const parte = f.consumo != null && total > 0 ? Math.min(100, (f.consumo / total) * 100) : 0
          return (
            <li key={f.clave} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold text-tinta">{f.nombre}</h3>
                <p className="text-sm text-gray-500">
                  <span className="font-heading text-xl font-bold text-tinta tabular-nums">{f.consumo != null ? fijo(f.consumo, 2) : '—'}</span>
                  {' '}de <span className="font-semibold text-tinta tabular-nums">{fijo(total, 2)} g</span>
                </p>
              </div>
              <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100"><div className={cn('barra-se-llena h-full rounded-full', bien ? 'bg-monte' : 'bg-red-500')} style={{ width: `${parte}%` }} /></div>
              <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-xs">
                <span className="text-gray-500">Mantenimiento {fijo(f.mantenimiento, 2)} g + producción {fijo(f.produccion, 2)} g</span>
                <span className={cn('font-semibold', dif == null ? 'text-gray-400' : bien ? 'text-green-700' : 'text-red-600')}>
                  {dif == null ? 'Sin datos para comparar' : bien ? <><Ic n="check" className="size-3" /> Alcanza, sobran {fijo(dif, 2)} g</> : <><Ic n="alerta" className="size-3" /> Faltan {fijo(-dif, 2)} g</>}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-gray-400">{vigencia ? `Requerimiento vigente desde ${vigencia}.` : 'Con valores por defecto: ajústalos en «Requerimientos».'}</p>
    </Panel>
  )
}
