'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Ic } from '@/components/ui/icon'
import MetasSemanalesEditor from '../MetasSemanalesEditor'
import { useReferencia } from '@/lib/useReferencia'
import { useBaseFinca } from '@/lib/useBaseFinca'
import { leerMetasSemanales, metasParaGuardar, semanasDelCiclo, type MetasSemanales } from '@/lib/metasPostura'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

/**
 * Las metas propias del lote, semana a semana (CB-14): al lado de cada semana
 * se ve la guía de la línea (o la tabla base de la finca) y se puede cambiar,
 * agregar o volver a la guía. Es el mismo dato que se edita en Configurar galpón.
 */
export default function MetasLoteModal({ open, onClose, lote, soloLectura, onUpdated }: {
  open: boolean
  onClose: () => void
  lote: LoteAves
  soloLectura: boolean
  onUpdated: (lote: LoteAves) => void
}) {
  // Se monta al abrir: arranca con las metas guardadas del lote
  const [metas, setMetas] = useState<MetasSemanales>(() => leerMetasSemanales(lote.metas_postura_semanal))
  const [guardando, setGuardando] = useState(false)
  const guia = useReferencia(lote.referencia_id)
  const base = useBaseFinca()
  const semanas = semanasDelCiclo(lote.fecha_nacimiento, lote.fecha_inicio_postura, lote.semanas_ciclo_postura)

  async function guardar() {
    setGuardando(true)
    const { data, error } = await createClient().from('lotes_aves')
      .update({ metas_postura_semanal: metasParaGuardar(metas) }).eq('id', lote.id).select().single()
    setGuardando(false)
    if (error || !data) { toast.error('No se pudieron guardar las metas'); return }
    toast.success('Metas del lote guardadas')
    onUpdated(data)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle><Ic n="meta" /> Metas de {lote.nombre}</DialogTitle>
          <p className="text-sm text-gray-500">
            {soloLectura
              ? 'Las metas del lote. Este lote ya está cerrado o no te toca cambiarlas: solo se ven.'
              : 'Cambia la meta de postura de una semana o pon una donde no haya. Las semanas sin meta propia usan la guía.'}
          </p>
        </DialogHeader>
        <MetasSemanalesEditor semanas={semanas} metas={metas} onChange={setMetas}
          aves={lote.aves_actuales} pico={lote.meta_postura_pct != null ? Number(lote.meta_postura_pct) : null}
          semanaInicio={semanas[0] ?? null} guia={guia} base={base} abiertoAlInicio soloLectura={soloLectura} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{soloLectura ? 'Cerrar' : 'Cancelar'}</Button>
          {!soloLectura && (
            <Button type="button" onClick={guardar} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">
              {guardando ? 'Guardando…' : 'Guardar metas'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
