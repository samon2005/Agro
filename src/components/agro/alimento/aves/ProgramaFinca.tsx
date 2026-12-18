'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { usePermisos } from '@/components/agro/RolProvider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Ic } from '@/components/ui/icon'
import { cargarLineasReferencia, type LineaReferencia } from '@/lib/referencias'
import FasesAlimentoReferencia from '@/components/agro/aves/referencias/FasesAlimentoReferencia'
import type { Database } from '@/types/database'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

interface Props {
  fincaId: string
  lotes: LoteAves[]
  /** Un galpón cambió de programa: quien muestra los galpones los vuelve a leer */
  onCambio?: () => void
}

const nombreLinea = (l: LineaReferencia) => (l.finca_id ? `${l.nombre} · de la finca` : `${l.nombre} · guía`)

/**
 * CB-129: el programa de alimentación se define aquí, en Alimento. Administrador, Zootecnista y Asesor
 * lo editan; los demás lo ven. Cada galpón usa uno de estos programas y lo ve en su pestaña Alimento.
 */
export default function ProgramaFinca({ fincaId, lotes, onCambio }: Props) {
  const supabase = createClient()
  const { manejarLotes: edita } = usePermisos()
  const [lineas, setLineas] = useState<LineaReferencia[]>([])
  const [cargando, setCargando] = useState(true)
  const [lineaId, setLineaId] = useState('')
  const [comparar, setComparar] = useState('')
  const [lotesLocal, setLotesLocal] = useState<Pick<LoteAves, 'id' | 'nombre' | 'referencia_id' | 'estado'>[]>([])
  const [nuevo, setNuevo] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState(false)
  const [quitando, setQuitando] = useState(false)
  // CB-136: «Usar esta guía»: a qué galpones se les pone como programa en uso
  const [activando, setActivando] = useState(false)
  const [marcados, setMarcados] = useState<Set<string>>(new Set())

  const recargar = useCallback(async (elegir?: string) => {
    const ls = await cargarLineasReferencia(supabase, fincaId)
    setLineas(ls)
    setLineaId(prev => elegir ?? (ls.some(l => l.id === prev) ? prev : (ls.find(l => lotes.some(x => x.referencia_id === l.id))?.id ?? ls[0]?.id ?? '')))
    setCargando(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fincaId])
  useEffect(() => { recargar() }, [recargar])
  useEffect(() => {
    setLotesLocal(lotes.filter(l => l.estado !== 'finalizado' && l.estado !== 'vendido').map(l => ({ id: l.id, nombre: l.nombre, referencia_id: l.referencia_id, estado: l.estado })))
  }, [lotes])

  const actual = lineas.find(l => l.id === lineaId) ?? null
  const otra = lineas.find(l => l.id === comparar) ?? null
  const usanActual = lotesLocal.filter(l => l.referencia_id === lineaId)

  async function hacerPropio() {
    if (!actual) return
    setTrabajando(true)
    const { data, error } = await dbGenerico(supabase).rpc('copiar_referencia', {
      p_linea: actual.id, p_finca: fincaId, p_nombre: `${actual.nombre.replace(/ \(finca\)$/, '')} (finca)`,
    })
    setTrabajando(false)
    if (error || !data) { toast.error('No se pudo crear el programa de la finca'); return }
    toast.success('Programa de la finca creado: ajústalo a tu manejo')
    await recargar(data as string)
  }

  async function crearDesdeCero() {
    const nombre = (nuevo ?? '').trim()
    if (!nombre) { toast.error('Ponle un nombre al programa'); return }
    setTrabajando(true)
    const { data, error } = await supabase.from('lineas_referencia')
      .insert({ finca_id: fincaId, codigo: `finca-${Date.now().toString(36)}`, nombre, especie: 'aves_ponedoras' })
      .select('id').single()
    setTrabajando(false)
    if (error || !data) { toast.error('No se pudo crear el programa'); return }
    setNuevo(null)
    toast.success('Programa creado: agrega sus fases con «Ajustar fases»')
    await recargar(data.id)
  }

  async function usarEnGalpon(loteId: string, referenciaId: string) {
    const { error } = await supabase.from('lotes_aves').update({ referencia_id: referenciaId }).eq('id', loteId)
    if (error) { toast.error('No se pudo cambiar el programa del galpón'); return }
    setLotesLocal(prev => prev.map(l => (l.id === loteId ? { ...l, referencia_id: referenciaId } : l)))
    toast.success('El galpón usa ahora ese programa')
    onCambio?.()
  }

  /** CB-136: el programa elegido pasa a ser el «En uso» de los galpones marcados; el anterior queda como referencia */
  async function usarEnMarcados() {
    if (!actual || marcados.size === 0) { toast.error('Marca al menos un galpón'); return }
    setTrabajando(true)
    const { error } = await supabase.from('lotes_aves').update({ referencia_id: actual.id }).in('id', [...marcados])
    setTrabajando(false)
    if (error) { toast.error('No se pudo activar el programa'); return }
    setLotesLocal(prev => prev.map(l => (marcados.has(l.id) ? { ...l, referencia_id: actual.id } : l)))
    toast.success(`${actual.finca_id ? 'El programa' : 'La guía'} quedó «En uso» en ${marcados.size} galpón${marcados.size === 1 ? '' : 'es'}`)
    setActivando(false)
    onCambio?.()
  }

  async function quitar() {
    if (!actual?.finca_id) return
    if (!quitando) { setQuitando(true); return }
    setTrabajando(true)
    const { error } = await supabase.from('lineas_referencia').delete().eq('id', actual.id)
    setTrabajando(false); setQuitando(false)
    if (error) { toast.error('No se pudo quitar el programa'); return }
    toast.success('Programa quitado')
    await recargar(lineas.find(l => l.id !== actual.id && !l.finca_id)?.id)
  }

  if (cargando) return <Card><CardContent className="py-6 text-sm text-gray-400">Cargando programas…</CardContent></Card>

  const items = Object.fromEntries(lineas.map(l => [l.id, nombreLinea(l)]))
  const sinPrograma: Record<string, string> = { ...items, '': 'Elige un programa' }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-700"><Ic n="meta" /> Programa de alimentación</CardTitle>
          <p className="text-xs text-gray-400">
            Qué alimento le toca a las aves según su edad (y su peso o postura). La guía de la línea genética siempre está y no se borra;
            la finca puede hacer su propia copia y ajustarla.{!edita && ' Solo el Administrador, el Zootecnista y el Asesor lo cambian.'}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[14rem] flex-1 space-y-1">
              <p className="text-xs text-gray-500">Programa</p>
              <Select value={lineaId} onValueChange={v => { setLineaId(v ?? ''); setQuitando(false) }} items={items}>
                <SelectTrigger><SelectValue placeholder="Elige un programa" /></SelectTrigger>
                <SelectContent>{lineas.map(l => <SelectItem key={l.id} value={l.id}>{nombreLinea(l)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {edita && actual && !actual.finca_id && (
              <Button size="sm" onClick={hacerPropio} disabled={trabajando}>Hacer el programa de la finca</Button>
            )}
            {edita && actual?.finca_id && (
              <Button
                size="sm" variant="ghost" disabled={trabajando || usanActual.length > 0}
                title={usanActual.length > 0 ? 'Hay galpones usándolo: cámbialos a otro programa primero' : undefined}
                className={quitando ? 'bg-red-600 text-white hover:bg-red-700' : 'text-red-600'}
                onClick={quitar}
              >
                {quitando ? '¿Quitar este programa?' : <><Ic n="borrar" /> Quitar</>}
              </Button>
            )}
            {edita && actual && (
              <Button size="sm" variant="outline" className="border-green-700 text-green-800"
                onClick={() => { setMarcados(new Set(lotesLocal.filter(l => l.referencia_id !== actual.id).map(l => l.id))); setActivando(v => !v) }}>
                {actual.finca_id ? 'Usar este programa' : 'Usar esta guía'}
              </Button>
            )}
            {edita && nuevo == null && (
              <Button size="sm" variant="outline" onClick={() => setNuevo('')}>+ Programa desde cero</Button>
            )}
          </div>
          {nuevo != null && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-green-50 p-3">
              <Input className="max-w-xs bg-white" placeholder="Nombre del programa (ej: Programa Los Alisos)" value={nuevo} onChange={e => setNuevo(e.target.value)} />
              <Button size="sm" onClick={crearDesdeCero} disabled={trabajando}>Crear</Button>
              <Button size="sm" variant="ghost" onClick={() => setNuevo(null)}>Cancelar</Button>
            </div>
          )}
          {activando && actual && (
            <div className="space-y-2 rounded-lg bg-green-50 p-3 text-sm">
              <p className="font-medium text-green-900">¿En qué galpones quedará «En uso»?</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {lotesLocal.map(l => (
                  <label key={l.id} className="flex items-center gap-1.5">
                    <input type="checkbox" checked={marcados.has(l.id)} onChange={e => setMarcados(prev => { const n = new Set(prev); if (e.target.checked) n.add(l.id); else n.delete(l.id); return n })} />
                    {l.nombre}{l.referencia_id === actual.id ? ' (ya lo usa)' : ''}
                  </label>
                ))}
              </div>
              <p className="text-xs text-green-800">El programa que usaba cada galpón queda como referencia. Cada galpón siempre tiene uno en uso.</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={usarEnMarcados} disabled={trabajando}>Confirmar</Button>
                <Button size="sm" variant="ghost" onClick={() => setActivando(false)}>Cancelar</Button>
              </div>
            </div>
          )}
          {actual && (
            <p className="text-xs text-gray-500">
              {usanActual.length > 0
                ? <><span className="mr-1.5 rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800">En uso</span>{usanActual.map(l => l.nombre).join(', ')}.</>
                : 'Ningún galpón lo usa todavía: queda como referencia.'}
            </p>
          )}
        </CardContent>
      </Card>

      {actual && (
        <Card>
          <CardContent className="pt-4">
            <FasesAlimentoReferencia key={actual.id} lineaId={actual.id} editable={edita && !!actual.finca_id} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-700">Comparar con otro programa</CardTitle>
          <p className="text-xs text-gray-400">Pon la guía y la copia de la finca lado a lado para ver en qué se diferencian.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="max-w-sm">
            <Select value={comparar} onValueChange={v => setComparar(v ?? '')} items={{ ...items, '': 'Elige otro programa' }}>
              <SelectTrigger><SelectValue placeholder="Elige otro programa" /></SelectTrigger>
              <SelectContent>{lineas.filter(l => l.id !== lineaId).map(l => <SelectItem key={l.id} value={l.id}>{nombreLinea(l)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {actual && otra && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div><p className="mb-1 text-sm font-medium text-gray-700">{nombreLinea(actual)}</p><FasesAlimentoReferencia key={`a-${actual.id}`} lineaId={actual.id} editable={false} /></div>
              <div><p className="mb-1 text-sm font-medium text-gray-700">{nombreLinea(otra)}</p><FasesAlimentoReferencia key={`b-${otra.id}`} lineaId={otra.id} editable={false} /></div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-gray-700">Programa «En uso» de cada galpón</CardTitle>
          <p className="text-xs text-gray-400">Cada galpón tiene uno solo en uso, y es el que da las sugerencias de consumo por edad y peso. Un galpón nuevo arranca con la guía de su línea.</p>
        </CardHeader>
        <CardContent className="space-y-2">
          {lotesLocal.length === 0 ? <p className="text-sm text-gray-400">No hay galpones con aves.</p> : lotesLocal.map(l => (
            <div key={l.id} className="flex flex-wrap items-center gap-2">
              <span className="w-40 text-sm font-medium text-gray-800">{l.nombre}</span>
              {edita ? (
                <div className="min-w-[14rem] flex-1 sm:max-w-sm">
                  <Select value={l.referencia_id ?? ''} onValueChange={v => v && usarEnGalpon(l.id, v)} items={sinPrograma}>
                    <SelectTrigger><SelectValue placeholder="Elige un programa" /></SelectTrigger>
                    <SelectContent>{lineas.map(x => <SelectItem key={x.id} value={x.id}>{nombreLinea(x)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ) : (
                <span className="text-sm text-gray-600">{sinPrograma[l.referencia_id ?? ''] ?? 'Sin programa'}</span>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
