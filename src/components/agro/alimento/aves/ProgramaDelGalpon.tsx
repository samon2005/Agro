'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { useFinca } from '@/components/agro/FincaProvider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Ic } from '@/components/ui/icon'
import { cargarLineasReferencia, guiaActivaDeLinea, guiasDeLinea, type LineaReferencia } from '@/lib/referencias'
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
 * CB-156 — Al registrar aves: el programa de alimentación del galpón se elige entre las guías
 * que de verdad están registradas para esa línea (el Banco de Guías), cada una con su nombre.
 * Con una sola, sale esa; sin guías, lo dice. Viene la guía activa de la línea.
 */
export default function ProgramaDelGalpon({ fincaId, lineaGenetica, value, onChange, onCreado }: Props) {
  const { fincaActual } = useFinca()
  const [lineas, setLineas] = useState<LineaReferencia[]>([])
  const [galpones, setGalpones] = useState<{ linea_genetica: string | null; referencia_id: string | null; estado: string }[]>([])
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [version, setVersion] = useState(0)
  // Si ya se eligió a mano en esta ventana, no se vuelve a proponer sola
  const elegida = useRef(false)

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    Promise.all([
      cargarLineasReferencia(supabase, fincaId),
      supabase.from('lotes_aves').select('linea_genetica, referencia_id, estado').eq('finca_id', fincaId),
    ]).then(([l, g]) => { if (vigente) { setGalpones(g.data ?? []); setLineas(l) } })
    return () => { vigente = false }
  }, [fincaId, version])

  const guias = guiasDeLinea(lineas, lineaGenetica || null)
  const activa = guiaActivaDeLinea(lineas, fincaActual?.guias_activas, galpones, lineaGenetica || null)
  const actual = lineas.find(l => l.id === value) ?? null
  const esPropio = !!actual?.finca_id
  // Lo elegido aparece siempre, aunque no sea de esta línea (por ejemplo, al cambiar la línea después)
  const opciones = actual && !guias.some(g => g.id === actual.id) ? [...guias, actual] : guias

  // Una sola guía: sale sola y ya elegida
  const unica = opciones.length === 1 ? opciones[0] : null
  useEffect(() => {
    if (unica && value !== unica.id && !elegida.current) onChange(unica.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unica?.id, value])

  /** Parte de la guía elegida (o de la oficial de la línea) y queda lista para ajustar */
  async function crear() {
    const titulo = nombre.trim()
    if (!titulo) { toast.error('Ponle un nombre a tu guía'); return }
    if (lineas.some(l => l.nombre.trim().toLowerCase() === titulo.toLowerCase())) { toast.error('Ya hay una guía con ese nombre: ponle otro'); return }
    setTrabajando(true)
    const supabase = createClient()
    const base = guias[0]?.id
    const { data, error } = base
      ? await dbGenerico(supabase).rpc('copiar_referencia', { p_linea: base, p_finca: fincaId, p_nombre: titulo })
      : await supabase.from('lineas_referencia')
        .insert({ finca_id: fincaId, codigo: `finca-${Date.now().toString(36)}`, nombre: titulo, especie: 'aves_ponedoras' })
        .select('id').single()
    setTrabajando(false)
    const id = typeof data === 'string' ? data : data?.id
    if (error || !id) { toast.error('No se pudo crear la guía'); return }
    setCreando(false); setNombre('')
    setVersion(v => v + 1)
    onCreado()
    elegida.current = true
    onChange(id)
    toast.success('Guía creada: ajusta sus fases')
  }

  const tarjeta = (marcada: boolean) => cn('rounded-2xl border p-3 text-left transition-colors', marcada ? 'border-monte bg-green-50' : 'border-gray-200 bg-white hover:border-green-600')

  return (
    // Enter dentro de las fases no debe guardar el lote completo
    <div className="space-y-3" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault() }}>
      <p className="text-sm font-medium text-gray-900">Programa de alimentación</p>

      {!lineaGenetica ? (
        <p className="rounded-2xl border border-dashed border-gray-300 p-3 text-xs text-gray-500">Elige primero la línea genética: aquí salen las guías que tiene registradas.</p>
      ) : opciones.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 p-3 text-xs text-gray-500">Esta línea no tiene guía. Puedes crear la tuya con «Agregar guía».</p>
      ) : (
        <div className={cn('grid gap-2', opciones.length > 1 && 'sm:grid-cols-2')}>
          {opciones.map(g => (
            <button key={g.id} type="button" aria-pressed={g.id === value}
              onClick={() => { elegida.current = true; setCreando(false); onChange(g.id) }} className={tarjeta(g.id === value)}>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-semibold text-tinta">{g.nombre}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold', g.finca_id ? 'bg-yema-100 text-tinta' : 'bg-gray-100 text-gray-600')}>{g.finca_id ? 'Propia' : 'Oficial'}</span>
                {g.id === activa?.id && opciones.length > 1 && <span className="rounded-full bg-green-600 px-2 py-0.5 text-[0.6875rem] font-semibold text-white">Activa</span>}
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">{g.finca_id ? 'La de tu finca, con sus fases.' : `Las fases de la guía ${g.nombre}.`}</span>
            </button>
          ))}
        </div>
      )}

      {lineaGenetica && !creando && (
        <button type="button" onClick={() => setCreando(true)} className="rounded-full border border-dashed border-gray-300 px-3 py-1.5 text-xs font-medium text-monte hover:border-green-600">
          <Ic n="mas" className="size-3" /> Agregar guía
        </button>
      )}
      {creando && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 p-3">
          <Input className="min-w-40 flex-1" placeholder="Nombre (ej: ISA Brown clima cálido)" value={nombre} onChange={e => setNombre(e.target.value)} />
          <Button type="button" onClick={crear} disabled={trabajando}>Crear</Button>
          <Button type="button" variant="outline" onClick={() => { setCreando(false); setNombre('') }}>Cancelar</Button>
        </div>
      )}

      {esPropio && !creando && (
        <div className="space-y-3 rounded-2xl border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Toca «Ajustar fases» para cambiar nombres y semanas, quitar o agregar etapas (pre-inicio, por ejemplo). Guarda las fases antes de guardar el lote.</p>
          <FasesAlimentoReferencia key={value} lineaId={value} editable />
        </div>
      )}
    </div>
  )
}
