'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Ic } from '@/components/ui/icon'
import { cargarLineasReferencia, referenciaParaLinea, type LineaReferencia } from '@/lib/referencias'
import FasesAlimentoReferencia from '@/components/agro/aves/referencias/FasesAlimentoReferencia'
import { cn } from '@/lib/utils'

interface Props {
  fincaId: string
  lineaGenetica: string
  /** La referencia del galpón: de ella salen las fases */
  value: string
  onChange: (referenciaId: string) => void
  /** Se creó un programa: quien tenga la lista de referencias la vuelve a leer */
  onCreado: () => void
}

/**
 * Al registrar aves: trabajar con el programa de alimentación del sistema (el de
 * la guía de la línea) o con uno de la finca, con sus propias etapas y semanas.
 */
export default function ProgramaDelGalpon({ fincaId, lineaGenetica, value, onChange, onCreado }: Props) {
  const [lineas, setLineas] = useState<LineaReferencia[]>([])
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    cargarLineasReferencia(createClient(), fincaId).then(l => { if (vigente) setLineas(l) })
    return () => { vigente = false }
  }, [fincaId, version])

  const sistema = referenciaParaLinea(lineas.filter(l => !l.finca_id), lineaGenetica)
  const propios = lineas.filter(l => l.finca_id)
  const actual = lineas.find(l => l.id === value) ?? null
  const esPropio = !!actual?.finca_id

  /** Parte de la guía de la línea (o en blanco, si no tiene) y queda lista para ajustar */
  async function crear() {
    const titulo = nombre.trim()
    if (!titulo) { toast.error('Ponle un nombre a tu programa'); return }
    setTrabajando(true)
    const supabase = createClient()
    const base = actual?.id ?? sistema?.id
    const { data, error } = base
      ? await dbGenerico(supabase).rpc('copiar_referencia', { p_linea: base, p_finca: fincaId, p_nombre: titulo })
      : await supabase.from('lineas_referencia')
        .insert({ finca_id: fincaId, codigo: `finca-${Date.now().toString(36)}`, nombre: titulo, especie: 'aves_ponedoras' })
        .select('id').single()
    setTrabajando(false)
    const id = typeof data === 'string' ? data : data?.id
    if (error || !id) { toast.error('No se pudo crear el programa'); return }
    setCreando(false); setNombre('')
    setVersion(v => v + 1)
    onCreado()
    onChange(id)
    toast.success('Programa creado: ajusta sus fases')
  }

  const tarjeta = (activa: boolean) => cn('rounded-2xl border p-3 text-left transition-colors', activa ? 'border-monte bg-green-50' : 'border-gray-200 bg-white hover:border-green-600')

  return (
    // Enter dentro de las fases no debe guardar el lote completo
    <div className="space-y-3" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault() }}>
      <p className="text-sm font-medium text-gray-900">Programa de alimentación</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={!sistema} onClick={() => { setCreando(false); onChange(sistema?.id ?? '') }} aria-pressed={!!actual && !esPropio} className={cn(tarjeta(!!actual && !esPropio), 'disabled:opacity-50')}>
          <span className="block text-sm font-semibold text-tinta">El del sistema</span>
          <span className="block text-xs text-gray-500">{sistema ? `Las fases de la guía ${sistema.nombre}.` : lineaGenetica ? 'Esta línea no tiene guía.' : 'Elige primero la línea genética.'}</span>
        </button>
        <button type="button" onClick={() => { if (propios.length) { setCreando(false); onChange(propios[0].id) } else setCreando(true) }} aria-pressed={esPropio} className={tarjeta(esPropio || creando)}>
          <span className="block text-sm font-semibold text-tinta">El de mi finca</span>
          <span className="block text-xs text-gray-500">Tus etapas, con sus nombres, semanas y gramos.</span>
        </button>
      </div>

      {(esPropio || creando) && (
        <div className="space-y-3 rounded-2xl border border-gray-200 p-3">
          {propios.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {propios.map(p => (
                <button key={p.id} type="button" onClick={() => { setCreando(false); onChange(p.id) }} aria-pressed={p.id === value}
                  className={cn('rounded-full px-3 py-1.5 text-xs font-medium', p.id === value ? 'bg-monte text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>
                  {p.nombre}
                </button>
              ))}
              <button type="button" onClick={() => setCreando(true)} className="rounded-full border border-dashed border-gray-300 px-3 py-1.5 text-xs font-medium text-monte">
                <Ic n="mas" className="size-3" /> Otro nuevo
              </button>
            </div>
          )}
          {creando && (
            <div className="flex flex-wrap gap-2">
              <Input className="min-w-40 flex-1" placeholder="Nombre (ej: Programa de la finca)" value={nombre} onChange={e => setNombre(e.target.value)} />
              <Button type="button" onClick={crear} disabled={trabajando}>Crear</Button>
            </div>
          )}
          {esPropio && !creando && (
            <>
              <p className="text-xs text-gray-500">Toca «Ajustar fases» para cambiar nombres y semanas, quitar o agregar etapas (pre-inicio, por ejemplo). Guarda las fases antes de guardar el lote.</p>
              <FasesAlimentoReferencia key={value} lineaId={value} editable />
            </>
          )}
        </div>
      )}
    </div>
  )
}
