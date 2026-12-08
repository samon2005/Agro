'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { Button } from '@/components/ui/button'
import { Ic } from '@/components/ui/icon'
import { hoyLocal } from '@/lib/fechas'
import { LABORES, alCambiarLabores, finalizarLabor, horaDe, iniciarLabor, textoDuracion, type Labor, type TipoLabor } from '@/lib/labores'
import HorasLaborModal from './HorasLaborModal'

/** "Iniciar vacunación" o "Finalizar vacunación", según vaya la labor propia (CB-30) */
export function BotonIniciarFinalizar({ fincaId, labor, abierta, desde, deshabilitado }: {
  fincaId: string
  labor: TipoLabor
  /** La labor propia que va en curso; sin ella, el botón inicia */
  abierta: Labor | null
  desde: { tareaId: string } | { labor: TipoLabor; loteId: string }
  deshabilitado?: boolean
}) {
  const [guardando, setGuardando] = useState(false)
  const [pideHora, setPideHora] = useState(false)
  const nombre = LABORES[labor].b

  async function tocar() {
    // La que quedó de otro día: se pregunta a qué hora terminó
    if (abierta && abierta.fecha < hoyLocal()) { setPideHora(true); return }
    setGuardando(true)
    const supabase = createClient()
    const r = abierta ? await finalizarLabor(supabase, abierta.id) : await iniciarLabor(supabase, fincaId, desde)
    setGuardando(false)
    if (r.error) { toast.error(r.error); return }
    if (r.labor) {
      toast.success(abierta
        ? `${LABORES[labor].t}: duró ${textoDuracion(r.labor.duracion_min ?? 0)}`
        : `${LABORES[labor].t} en curso desde las ${horaDe(r.labor.inicio)}`)
    }
  }

  return (
    <>
      <Button type="button" size="sm" disabled={guardando || deshabilitado} onClick={tocar} variant={abierta ? 'outline' : 'default'}
        className={abierta ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100' : 'bg-green-700 text-white hover:bg-green-800'}>
        <Ic n={abierta ? 'listo' : 'reloj'} /> {guardando ? 'Guardando…' : `${abierta ? 'Finalizar' : 'Iniciar'} ${nombre}`}
      </Button>
      {pideHora && abierta && <HorasLaborModal labor={abierta} modo="olvidada" onClose={() => setPideHora(false)} />}
    </>
  )
}

/**
 * El cronómetro de la labor dentro de los formularios del galpón: pesaje, vacuna,
 * tratamiento, desinfección y registro del día. Se puede cerrar el formulario y
 * volver: la labor sigue en curso.
 */
export default function LaborEnFormulario({ fincaId, loteId, labor }: { fincaId: string; loteId: string; labor: TipoLabor }) {
  const [abierta, setAbierta] = useState<Labor | null>(null)
  const [ultima, setUltima] = useState<Labor | null>(null)
  const [listo, setListo] = useState(false)

  const cargar = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await dbGenerico(supabase).from('labores_animales').select('*')
      .eq('finca_id', fincaId).eq('operario_id', user.id).eq('lote_id', loteId).eq('labor', labor)
      .order('inicio', { ascending: false }).limit(10)
    const filas = (data ?? []) as Labor[]
    setAbierta(filas.find(l => !l.fin) ?? null)
    setUltima(filas.find(l => l.fin && l.fecha === hoyLocal()) ?? null)
    setListo(true)
  }, [fincaId, loteId, labor])

  useEffect(() => { cargar(); return alCambiarLabores(cargar) }, [cargar])

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
      <p className="text-xs text-gray-600">
        {abierta ? `En curso desde las ${horaDe(abierta.inicio)}${abierta.fecha < hoyLocal() ? ` del ${new Date(abierta.inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}` : ''}`
          : ultima ? `Hoy: de ${horaDe(ultima.inicio)} a ${horaDe(ultima.fin!)} · ${textoDuracion(ultima.duracion_min ?? 0)}`
          : 'Mide cuánto demora la labor'}
      </p>
      <BotonIniciarFinalizar fincaId={fincaId} labor={labor} abierta={abierta} desde={{ labor, loteId }} deshabilitado={!listo} />
    </div>
  )
}
