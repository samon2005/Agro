'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { cargarLineasReferencia, guiaEnUsoDeLinea, type LineaReferencia } from '@/lib/referencias'

type Galpon = { linea_genetica: string | null; referencia_id: string | null; estado: string }

/**
 * CB-160: al registrar aves el programa de alimentación solo se informa: el lote usa la guía activa de su
 * línea. Las guías se eligen y se ajustan en Alimento → Programa de alimentación, no aquí.
 */
export default function ProgramaDelGalpon({ fincaId, lineaGenetica, value, onChange }: {
  fincaId: string
  lineaGenetica: string
  /** La referencia del galpón: de ella salen las sugerencias */
  value: string
  onChange: (referenciaId: string) => void
}) {
  const { fincaActual, refetch } = useFinca()
  const [datos, setDatos] = useState<{ lineas: LineaReferencia[]; galpones: Galpon[] } | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    Promise.all([
      cargarLineasReferencia(supabase, fincaId),
      supabase.from('lotes_aves').select('linea_genetica, referencia_id, estado').eq('finca_id', fincaId),
    ]).then(([lineas, g]) => { if (vigente) setDatos({ lineas, galpones: g.data ?? [] }) })
    return () => { vigente = false }
  }, [fincaId, version])

  const activa = datos && lineaGenetica ? guiaEnUsoDeLinea(datos.lineas, fincaActual?.guias_activas, datos.galpones, lineaGenetica) : null
  const falta = !!datos && !!lineaGenetica && !activa

  // El lote siempre lleva la guía activa de su línea
  useEffect(() => {
    if (datos && (activa?.id ?? '') !== value) onChange(activa?.id ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos, activa?.id, value])

  // El enlace abre el programa en otra pestaña para no perder lo escrito: al volver se lee de nuevo
  useEffect(() => {
    if (!falta) return
    const alVolver = () => { refetch(); setVersion(v => v + 1) }
    window.addEventListener('focus', alVolver)
    return () => window.removeEventListener('focus', alVolver)
  }, [falta, refetch])

  if (!datos || !lineaGenetica) return null
  if (falta) return (
    <p className="text-xs text-amber-800">
      Esta línea no tiene guía activa: defínela en{' '}
      <Link href="/alimento?tab=programa" target="_blank" className="font-semibold underline">Programa de alimentación</Link>.
    </p>
  )
  return <p className="text-xs text-gray-500">Programa de alimentación: <span className="font-medium text-gray-700">{activa!.finca_id ? activa!.nombre : `Guía ${activa!.nombre}`}</span> (guía activa)</p>
}
