'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { SISTEMAS_GRANJA, sistemaDeGranja, type SistemaGranja as Sistema } from '@/lib/cerdos'
import { Info } from '@/components/ui/info'

/**
 * Hasta dónde llega la granja con sus cerdos (José, 23 nov 2026): ciclo
 * completo, solo cría, cría y precebo, o solo engorde. Con eso la app sabe a qué
 * etapa pasa cada grupo y cuándo toca vender. Se guarda al tocarlo.
 */
export default function SistemaGranja({ fincaId, etapas, onCambio }: {
  fincaId: string
  etapas: string[] | null | undefined
  onCambio?: () => void
}) {
  const [actual, setActual] = useState<Sistema | null>(() => sistemaDeGranja(etapas))
  const [guardando, setGuardando] = useState(false)

  async function elegir(s: (typeof SISTEMAS_GRANJA)[number]) {
    if (s.value === actual || guardando) return
    setGuardando(true)
    const { data, error } = await createClient().from('fincas').update({ etapas_cerdos: [...s.etapas] }).eq('id', fincaId).select('id')
    setGuardando(false)
    if (error) { toast.error('No se pudo guardar el sistema de la granja'); return }
    if (!data || data.length === 0) { toast.error('No se guardó: solo el Dueño y el Administrador cambian el sistema de la granja'); return }
    setActual(s.value)
    toast.success(`Sistema de la granja: ${s.label.toLowerCase()}`)
    onCambio?.()
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-gray-700">Sistema de la granja <Info className="ml-1">Hasta qué etapa llegan los cerdos aquí: al terminarla, se venden.</Info></p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SISTEMAS_GRANJA.map(s => (
          <button key={s.value} type="button" disabled={guardando} onClick={() => elegir(s)} aria-pressed={actual === s.value}
            className={cn('rounded-lg border p-2.5 text-left transition-colors disabled:opacity-60',
              actual === s.value ? 'border-green-600 bg-green-50' : 'border-gray-200 hover:border-gray-300')}>
            <p className="text-sm font-semibold text-gray-800">{s.label}</p>
            <p className="text-[0.6875rem] leading-snug text-gray-500">{s.detalle}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
