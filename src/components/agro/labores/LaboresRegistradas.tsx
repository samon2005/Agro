'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { usePermisos } from '@/components/agro/RolProvider'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LABORES, alCambiarLabores, horaDe, promediosLabores, quedoEnCurso, textoDuracion, type Labor } from '@/lib/labores'
import HorasLaborModal from './HorasLaborModal'

/** Las labores de la finca entre dos fechas; null mientras carga */
export function useLabores(fincaId: string, desde: string, hasta: string): Labor[] | null {
  const clave = `${fincaId}|${desde}|${hasta}`
  const [datos, setDatos] = useState<{ clave: string; filas: Labor[] } | null>(null)
  const cargar = useCallback(async () => {
    const { data } = await dbGenerico(createClient()).from('labores_animales').select('*')
      .eq('finca_id', fincaId).gte('fecha', desde).lte('fecha', hasta).order('inicio', { ascending: false }).limit(5000)
    setDatos({ clave: `${fincaId}|${desde}|${hasta}`, filas: (data ?? []) as Labor[] })
  }, [fincaId, desde, hasta])
  useEffect(() => { cargar(); return alCambiarLabores(cargar) }, [cargar])
  return datos?.clave === clave ? datos.filas : null
}

const dia = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const VISIBLES = 15

/**
 * Cuánto demora cada labor con los animales (CB-30): el promedio por labor, de
 * todo el equipo o de una persona, y la lista con sus horas. El Administrador y
 * el Zootecnista corrigen desde aquí.
 */
export default function LaboresRegistradas({ labores }: { labores: Labor[] | null }) {
  const { corregirLabores } = usePermisos()
  const [persona, setPersona] = useState('')
  const [todas, setTodas] = useState(false)
  const [corrigiendo, setCorrigiendo] = useState<Labor | null>(null)

  const clavePersona = (l: Labor) => l.operario_id ?? l.persona ?? ''
  const personas = [...new Map((labores ?? []).map(l => [clavePersona(l), l.persona ?? 'Sin nombre'])).entries()]
  // Si la persona elegida no tiene labores en las fechas nuevas, se ve todo el equipo
  const elegida = personas.some(([id]) => id === persona) ? persona : ''
  const filas = (labores ?? []).filter(l => !elegida || clavePersona(l) === elegida)
  const promedios = promediosLabores(filas)

  return (
    <div className="superficie overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
        <div>
          <p className="text-sm font-medium text-gray-900">Duración de las labores</p>
          <p className="text-xs text-gray-500">Desde que se toca Iniciar hasta que se toca Finalizar</p>
        </div>
        {personas.length > 1 && (
          <select aria-label="Persona" value={elegida} onChange={e => setPersona(e.target.value)} className="h-8 rounded-md border border-gray-200 bg-white px-1.5 text-sm">
            <option value="">Todo el equipo</option>
            {personas.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
          </select>
        )}
      </div>

      {labores == null ? <p className="px-4 py-6 text-center text-sm text-gray-400">Cargando…</p>
        : filas.length === 0 ? <p className="px-4 py-6 text-center text-sm text-gray-400">Sin labores medidas en estas fechas</p> : (
        <>
          {promedios.length > 0 && (
            <div className="overflow-x-auto px-1 pt-3">
              <table className="w-full min-w-[460px] text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                    <th className="px-3 py-2 font-medium">Labor</th>
                    <th className="px-3 py-2 text-right font-medium">Veces</th>
                    <th className="px-3 py-2 text-right font-medium">Duración promedio</th>
                    <th className="px-3 py-2 text-right font-medium">La más corta</th>
                    <th className="px-3 py-2 text-right font-medium">La más larga</th>
                  </tr>
                </thead>
                <tbody>
                  {promedios.map(p => (
                    <tr key={p.labor} className="border-b border-gray-50">
                      <td className="px-3 py-2 font-medium text-gray-900">{LABORES[p.labor].t}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.veces}</td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">{textoDuracion(p.promedio)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600">{textoDuracion(p.corta)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600">{textoDuracion(p.larga)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <ul className="divide-y divide-gray-100 px-4 py-2">
            {(todas ? filas : filas.slice(0, VISIBLES)).map(l => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
                <div className="min-w-0">
                  <p className="text-gray-900">
                    <span className="font-medium">{LABORES[l.labor].t}</span>
                    {!l.fin && <span className={cn('ml-2 rounded-full px-1.5 py-0.5 text-xs', quedoEnCurso(l) ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800')}>{quedoEnCurso(l) ? 'Sin finalizar' : 'En curso'}</span>}
                  </p>
                  <p className="text-xs text-gray-500">
                    {[dia(l.fecha), l.persona, l.lugar, l.corregida_por ? `corregida por ${l.corregida_por}` : l.fin_a_mano ? 'hora de fin escrita después' : null].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-right tabular-nums text-gray-700">
                    {l.fin ? <>{horaDe(l.inicio)} a {horaDe(l.fin)} · <span className="font-medium text-gray-900">{textoDuracion(l.duracion_min ?? 0)}</span></> : `Desde las ${horaDe(l.inicio)}`}
                  </p>
                  {corregirLabores && <Button size="sm" variant="outline" className="text-xs" onClick={() => setCorrigiendo(l)}>Corregir</Button>}
                </div>
              </li>
            ))}
          </ul>
          {filas.length > VISIBLES && (
            <button onClick={() => setTodas(v => !v)} className="w-full border-t border-gray-100 py-2 text-xs font-medium text-green-800 hover:bg-gray-50">
              {todas ? `Ver solo ${VISIBLES}` : `Ver las ${filas.length}`}
            </button>
          )}
        </>
      )}
      {corrigiendo && <HorasLaborModal labor={corrigiendo} modo="corregir" onClose={() => setCorrigiendo(null)} />}
    </div>
  )
}
