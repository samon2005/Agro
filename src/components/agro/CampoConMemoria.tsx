'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/** Igual sin importar mayúsculas, tildes ni espacios de más: "proveedor  á" = "Proveedor a" */
export const normalizarTexto = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Si lo escrito ya está en la memoria (escrito casi igual), devuelve el nombre como quedó guardado */
export function nombreRecordado(escrito: string, opciones: string[]): string {
  const n = normalizarTexto(escrito)
  return opciones.find(o => normalizarTexto(o) === n) ?? escrito.trim()
}

/**
 * CB-80: un campo de texto que recuerda lo ya escrito en la finca (proveedores,
 * incubadoras). Al escribir sugiere los que coinciden; al tocar uno se llena.
 * Debajo, los más recientes para elegir con un toque. Las opciones llegan ya
 * ordenadas: primero las usadas hace menos.
 */
export default function CampoConMemoria({ value, onChange, opciones, placeholder, recientes = 4 }: {
  value: string
  onChange: (v: string) => void
  opciones: string[]
  placeholder?: string
  recientes?: number
}) {
  const [abierto, setAbierto] = useState(false)
  const n = normalizarTexto(value)
  const coinciden = opciones.filter(o => !n || normalizarTexto(o).includes(n)).slice(0, 8)
  const exacta = opciones.some(o => normalizarTexto(o) === n)
  const mostrar = abierto && coinciden.length > 0 && !(exacta && coinciden.length === 1)
  const chips = opciones.slice(0, recientes).filter(o => normalizarTexto(o) !== n)

  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          placeholder={placeholder}
          value={value}
          autoComplete="off"
          onChange={e => { onChange(e.target.value); setAbierto(true) }}
          onFocus={() => setAbierto(true)}
          // Se cierra un instante después, para que el toque en la sugerencia alcance a llegar
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onKeyDown={e => { if (e.key === 'Escape') setAbierto(false) }}
        />
        {mostrar && (
          <ul role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
            {coinciden.map(o => (
              <li key={o} role="option" aria-selected={normalizarTexto(o) === n}>
                <button type="button" className={cn('w-full px-3 py-1.5 text-left text-sm hover:bg-green-50', normalizarTexto(o) === n && 'font-medium text-green-800')}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => { onChange(o); setAbierto(false) }}>
                  {o}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs text-gray-400">Recientes:</span>
          {chips.map(o => (
            <button key={o} type="button" onClick={() => onChange(o)}
              className="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-700 hover:border-green-300 hover:bg-green-50">
              {o}
            </button>
          ))}
        </div>
      )}
      {value.trim() && !exacta && (
        <p className="text-xs text-gray-400">Nuevo: queda recordado para las próximas veces.</p>
      )}
    </div>
  )
}

/** CB-80: la memoria de "Proveedor o incubadora": lo escrito en los lotes de la finca, el más reciente primero */
export function useOrigenesAves(fincaId: string | null | undefined, activo = true) {
  const [lista, setLista] = useState<{ finca: string; nombres: string[] } | null>(null)
  useEffect(() => {
    if (!fincaId || !activo) return
    createClient().from('lotes_aves').select('origen_aves').eq('finca_id', fincaId).not('origen_aves', 'is', null)
      .order('fecha_inicio', { ascending: false }).limit(300)
      .then(({ data }) => {
        const nombres: string[] = []
        for (const l of data ?? []) {
          const o = (l.origen_aves ?? '').trim()
          if (o && o !== 'Importado de Excel' && !nombres.some(x => normalizarTexto(x) === normalizarTexto(o))) nombres.push(o)
        }
        setLista({ finca: fincaId, nombres })
      })
  }, [fincaId, activo])
  return lista && lista.finca === fincaId ? lista.nombres : []
}
