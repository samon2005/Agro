'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { useFinca } from '@/components/agro/FincaProvider'
import { usePermisos, useRolListo } from '@/components/agro/RolProvider'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { fincaConUbicacion } from '@/lib/registroFinca'

type Estado = 'hecho' | 'siguiente' | 'bloqueado' | 'disponible'
const TEXTO_ESTADO: Record<Estado, string> = { hecho: 'Hecho', siguiente: 'Siguiente', bloqueado: 'Bloqueado', disponible: 'Disponible' }

/**
 * El registro de una finca de ponedoras, en orden (CB-62): información de la
 * finca, alimento, lotes y equipo de trabajo. Cada paso espera al anterior, menos
 * el último, que no espera ni bloquea: son las personas, no las máquinas (CB-67), y
 * queda hecho cuando entra a la app alguien además del Dueño. Con los cuatro hechos se marca en la finca
 * (registro_completo_en) y no vuelve a salir. Solo lo ven el Dueño y el
 * Administrador. Los mismos cuatro pasos los revisa la base: registro_finca_completo (migración 110).
 */
export default function RegistroGuiado({ onEditarFinca }: { onEditarFinca: () => void }) {
  const { fincaActual: finca, refetch } = useFinca()
  const { configurarFinca } = usePermisos()
  const rolListo = useRolListo()
  const [hay, setHay] = useState<{ finca: string; galpones: boolean; alimento: boolean; lotes: boolean; equipo: boolean; invitados: boolean } | null>(null)

  const aplica = !!finca && rolListo && configurarFinca && !finca.registro_completo_en && (finca.tipo_produccion ?? []).includes('aves_ponedoras')
  const conUbicacion = fincaConUbicacion(finca)

  useEffect(() => {
    if (!aplica || !finca) return
    let vigente = true
    const supabase = createClient()
    const contar = { count: 'exact' as const, head: true }
    Promise.all([
      supabase.from('instalaciones').select('id', contar).eq('finca_id', finca.id).eq('especie', 'aves_ponedoras'),
      supabase.from('tipos_alimento_aves').select('id', contar).eq('finca_id', finca.id).eq('activo', true),
      supabase.from('lotes_aves').select('id', contar).eq('finca_id', finca.id),
      supabase.from('finca_miembros').select('perfil_id', contar).eq('finca_id', finca.id).neq('rol', 'propietario'),
      dbGenerico(supabase).rpc('finca_con_equipo_de_trabajo', { p_finca: finca.id }),
    ]).then(async ([g, a, l, m, e]) => {
      if (!vigente || g.error || a.error || l.error || m.error || e.error) return
      const r = { finca: finca.id, galpones: !!g.count, alimento: !!a.count, lotes: !!l.count, equipo: e.data === true, invitados: !!m.count }
      setHay(r)
      if (conUbicacion && r.galpones && r.alimento && r.lotes && r.equipo) {
        const { data } = await dbGenerico(supabase).rpc('marcar_registro_completo', { p_finca: finca.id })
        if (vigente && data === true) refetch()
      }
    })
    return () => { vigente = false }
    // refetch cambia la finca: al guardar sus datos se vuelve a revisar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aplica, finca])

  if (!aplica || !finca || hay?.finca !== finca.id) return null

  const hechos = [conUbicacion && hay.galpones, hay.alimento, hay.lotes, hay.equipo]
  if (hechos.every(Boolean)) return null
  const estado = (i: number): Estado => hechos[i] ? 'hecho' : i === 3 ? 'disponible' : hechos.slice(0, i).every(Boolean) ? 'siguiente' : 'bloqueado'
  const pasos: { t: string; d: string; href?: string }[] = [
    { t: 'Información de la finca', d: hechos[0] ? 'Ubicación y galpones' : !hay.galpones ? 'Registra al menos un galpón' : 'Pon la ubicación de la finca' },
    { t: 'Alimento', d: hechos[1] ? 'Ya hay alimento' : hechos[0] ? 'Registra al menos un alimento' : 'Primero la información de la finca', href: '/alimento' },
    { t: 'Lotes', d: hechos[2] ? 'Ya hay aves registradas' : hechos[0] && hechos[1] ? 'Registra las aves de un galpón' : 'Primero el alimento', href: '/aves-ponedoras' },
    { t: 'Equipo de trabajo', d: hechos[3] ? 'Ya hay personas en la finca' : hay.invitados ? 'Falta que entre a la app la persona que agregaste' : 'Agrega a las personas de la finca, cuando quieras', href: '/operarios' },
  ]

  return (
    <section aria-label="Registro de la finca" className="superficie mb-5 rounded-2xl p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-medium text-gray-900">Registra tu finca en orden</h3>
        <p className="text-xs text-gray-500">{hechos.filter(Boolean).length} de 4 pasos</p>
      </div>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {pasos.map((p, i) => {
          const e = estado(i)
          const clases = cn('flex h-full w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
            e === 'hecho' && 'border-green-200 bg-green-50/60 hover:bg-green-50',
            e === 'siguiente' && 'border-green-700 bg-white shadow-sm hover:bg-green-50/40',
            e === 'disponible' && 'border-gray-300 bg-white hover:border-green-600',
            e === 'bloqueado' && 'cursor-not-allowed border-dashed border-gray-200 bg-gray-50')
          const dentro = (
            <>
              <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                e === 'hecho' || e === 'siguiente' ? 'bg-green-700 text-white' : e === 'disponible' ? 'bg-gray-100 text-gray-700' : 'bg-gray-200 text-gray-500')}>
                {e === 'hecho' ? '✓' : e === 'bloqueado' ? <Ic n="bloqueado" className="size-3.5" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn('block text-sm font-semibold', e === 'bloqueado' ? 'text-gray-500' : 'text-gray-900')}>{i + 1}. {p.t}</span>
                <span className="block text-xs text-gray-500">{p.d}</span>
                <span className={cn('mt-1 inline-block text-[0.6875rem] font-medium', e === 'hecho' || e === 'siguiente' ? 'text-green-800' : 'text-gray-500')}>{TEXTO_ESTADO[e]}</span>
              </span>
            </>
          )
          return (
            <li key={p.t} aria-current={e === 'siguiente' ? 'step' : undefined}>
              {e === 'bloqueado' ? <div className={clases} aria-disabled>{dentro}</div>
                : p.href ? <Link href={p.href} className={clases}>{dentro}</Link>
                : <button type="button" onClick={onEditarFinca} className={clases}>{dentro}</button>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
