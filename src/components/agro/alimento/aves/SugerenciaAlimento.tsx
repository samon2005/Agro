'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { hoyLocal } from '@/lib/fechas'
import { semanaDeVida } from '@/lib/referencias'
import { useResumenSemanal } from '@/lib/useResumenSemanal'
import {
  cargarFases, faseSugerida, CATEGORIA_FASE_LABEL, CATEGORIAS_ALIMENTO_AVES, type FaseAlimento,
} from '@/lib/programaAlimento'
import type { Database } from '@/types/database'
import ChipTipoAlimento from './ChipTipoAlimento'
import { Ic } from '@/components/ui/icon'

type TipoAlimento = Database['public']['Tables']['tipos_alimento_aves']['Row']
type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

interface Props {
  /** Galpón que ya existe: de él salen la edad, el programa y el último peso */
  loteId?: string
  /** Aves que se están registrando (todavía no hay galpón): sus datos vienen del formulario */
  manual?: { fechaNacimiento: string | null; referenciaId: string | null; linea?: string; pesoG: number | null; enPostura?: boolean; nombre?: string }
  tipos: TipoAlimento[]
  /** Alimento elegido hoy, para marcarlo */
  elegidoId?: string
  onElegir: (id: string) => void
  /** Si no hay alimento de ese tipo: abre «+ Alimento» (solo quien puede crearlo) */
  onCrear?: () => void
}

const ETIQUETA: Record<string, string> = Object.fromEntries(CATEGORIAS_ALIMENTO_AVES.map(c => [c.value, c.label]))

/**
 * CB-128: al poner un consumo, dice qué tipo de alimento le toca al galpón por su edad (y su peso)
 * según el programa de alimentación, y deja elegir uno de los alimentos de la finca de ese tipo con un toque.
 * Es una sugerencia: no bloquea y se puede elegir otro.
 */
export default function SugerenciaAlimento({ loteId, manual, tipos, elegidoId, onElegir, onCrear }: Props) {
  const [lote, setLote] = useState<LoteAves | null>(null)
  const [pesoReal, setPesoReal] = useState<{ id: string; g: number | null } | null>(null)
  const [fases, setFases] = useState<{ id: string; lista: FaseAlimento[] } | null>(null)

  useEffect(() => {
    if (!loteId) return
    let vigente = true
    const supabase = createClient()
    supabase.from('lotes_aves').select('*').eq('id', loteId).maybeSingle().then(({ data }) => { if (vigente) setLote(data) })
    supabase.from('pesos_lote_aves').select('peso_promedio_g').eq('lote_id', loteId).order('fecha', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (vigente) setPesoReal({ id: loteId, g: data ? Number(data.peso_promedio_g) : null }) })
    return () => { vigente = false }
  }, [loteId])

  const actual = loteId ? (lote?.id === loteId ? lote : null) : null
  const referenciaId = loteId ? actual?.referencia_id ?? null : manual?.referenciaId ?? null
  const fechaNac = loteId ? actual?.fecha_nacimiento ?? null : manual?.fechaNacimiento ?? null
  // Último pesaje; si no hay, el peso promedio al llegar; si tampoco, solo la edad
  const pesoG = loteId
    ? (pesoReal?.id === loteId && pesoReal.g != null ? pesoReal.g : actual?.peso_llegada_g != null ? Number(actual.peso_llegada_g) : null)
    : manual?.pesoG ?? null
  const nombre = actual?.nombre ?? manual?.nombre
  const { filas } = useResumenSemanal(actual)

  useEffect(() => {
    if (!referenciaId) return
    let vigente = true
    cargarFases(createClient(), referenciaId).then(lista => { if (vigente) setFases({ id: referenciaId, lista }) })
    return () => { vigente = false }
  }, [referenciaId])

  const lista = fases && fases.id === referenciaId ? fases.lista : []
  const vida = semanaDeVida(fechaNac, hoyLocal())
  const enPostura = loteId ? actual?.estado === 'activo' : !!manual?.enPostura
  const sug = lista.length && fechaNac
    ? faseSugerida(lista, { vida, enPostura: !!enPostura, fechaNacimiento: fechaNac, posturas: filas.filter(f => f.etapa === 'postura').map(f => f.posturaPct), pesoG })
    : null
  // CB-138: si no puede sugerir por falta de guía o de programa, lo dice en vez de dejar el hueco
  const sinGuia = loteId ? actual != null && !actual.referencia_id : !!manual?.linea && !manual.referenciaId
  const sinPrograma = !!referenciaId && fases?.id === referenciaId && lista.length === 0
  if (sinGuia || sinPrograma) return (
    <p className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
      {sinGuia ? 'Esta línea no tiene guía' : 'La guía de esta línea no trae programa de alimentación'}: no se puede sugerir el alimento.
    </p>
  )
  if (!sug) return null

  // Si la fase cambia por peso y el último peso ya lo alcanzó, le toca la siguiente
  const porPeso = !enPostura && sug.fase.peso_cambio_g != null && pesoG != null && pesoG >= Number(sug.fase.peso_cambio_g) && sug.siguiente != null
  const fase = porPeso ? sug.siguiente! : sug.fase
  const delTipo = tipos.filter(t => t.activo && t.tipo_alimento_categoria === fase.categoria)
  const etiquetaTipo = CATEGORIA_FASE_LABEL[fase.categoria]
  const quien = nombre ? `este galpón` : 'estas aves'
  const edad = vida != null ? `aves de ${vida} semana${vida === 1 ? '' : 's'}${pesoG != null ? `, ${pesoReal && actual ? 'último peso' : 'peso'} ${Math.round(pesoG)} g` : ''}` : ''

  return (
    <div className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm">
      <p className="text-green-900">
        <Ic n="alimento" /> Para {quien}{edad ? ` (${edad})` : ''} el alimento indicado es <strong>{etiquetaTipo}</strong>.
      </p>
      {delTipo.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {delTipo.map(t => (
            <button
              key={t.id} type="button" onClick={() => onElegir(t.id)}
              className={`rounded-lg border bg-white px-2.5 py-1.5 text-left text-xs transition-colors hover:border-green-600 ${elegidoId === t.id ? 'border-green-600 ring-1 ring-green-600' : 'border-gray-200'}`}
            >
              <span className="mr-1.5 font-medium text-gray-800">{t.nombre}</span>
              <ChipTipoAlimento categoria={t.tipo_alimento_categoria} />
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-amber-800">
          La finca no tiene un alimento de tipo {ETIQUETA[fase.categoria] ?? etiquetaTipo}.{' '}
          {onCrear && <button type="button" className="font-medium underline" onClick={onCrear}>+ Alimento</button>}
        </p>
      )}
      <p className="text-xs text-green-800/70">Es una sugerencia del programa de alimentación: puedes elegir otro alimento.</p>
    </div>
  )
}
