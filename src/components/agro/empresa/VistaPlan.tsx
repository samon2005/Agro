'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Panel } from '@/components/agro/alimento/aves/PanelAlimento'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { campo, db, fecha, mil, type Meta, type Texto } from './tipos'

const TEXTOS: { clave: Texto['clave']; titulo: string; icono: NombreIcono }[] = [
  { clave: 'mision', titulo: 'Misión', icono: 'brote' },
  { clave: 'vision', titulo: 'Visión 2027', icono: 'idea' },
  { clave: 'valores', titulo: 'Valores', icono: 'check' },
]
const AREAS = ['Clientes', 'Ventas', 'Producto', 'Marca', 'Equipo', 'Finanzas']
const VACIA = { titulo: '', area: 'Clientes', objetivo: '', avance: '0', unidad: '', fecha_limite: '2027-12-31', responsable: '' }

export function BarraMetaEmpresa({ meta: m, onEditar }: { meta: Meta; onEditar?: () => void }) {
  const pct = Math.min(100, (Number(m.avance) / Number(m.objetivo)) * 100)
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-sm font-semibold text-tinta">{m.titulo}</p>
        {onEditar && <button type="button" onClick={onEditar} aria-label={`Editar la meta ${m.titulo}`} className="shrink-0 text-gray-400 hover:text-monte"><Ic n="editar" /></button>}
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-monte" style={{ width: `${pct}%` }} /></div>
      <p className="mt-1 flex justify-between gap-2 text-xs text-gray-500">
        <span>{mil(m.avance)} de {mil(m.objetivo)} {m.unidad}{m.responsable ? ` · ${m.responsable}` : ''}</span>
        <span>{m.area}{m.fecha_limite ? ` · ${fecha(m.fecha_limite)}` : ''}</span>
      </p>
    </div>
  )
}

export default function VistaPlan({ textos, metas, recargar }: { textos: Texto[]; metas: Meta[]; recargar: () => Promise<void> }) {
  const [editando, setEditando] = useState<Meta | 'nueva' | null>(null)
  const [form, setForm] = useState(VACIA)
  const [confirmar, setConfirmar] = useState(false)

  function abrir(m: Meta | 'nueva') {
    setConfirmar(false)
    setForm(m === 'nueva' ? VACIA : { titulo: m.titulo, area: m.area, objetivo: String(m.objetivo), avance: String(m.avance), unidad: m.unidad ?? '', fecha_limite: m.fecha_limite ?? '', responsable: m.responsable ?? '' })
    setEditando(m)
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    const objetivo = Number(form.objetivo), avance = Number(form.avance)
    if (!form.titulo.trim() || !(objetivo > 0) || !(avance >= 0)) { toast.error('Escribe la meta, cuánto quieren lograr y cuánto llevan'); return }
    const datos = { titulo: form.titulo.trim(), area: form.area, objetivo, avance, unidad: form.unidad.trim() || null, fecha_limite: form.fecha_limite || null, responsable: form.responsable.trim() || null }
    const { error } = editando && editando !== 'nueva'
      ? await db().from('metas_empresa').update(datos).eq('id', editando.id)
      : await db().from('metas_empresa').insert(datos)
    if (error) { toast.error('No se pudo guardar'); return }
    setEditando(null)
    await recargar()
  }

  async function eliminar() {
    if (!editando || editando === 'nueva') return
    if (!confirmar) { setConfirmar(true); return }
    const { error } = await db().from('metas_empresa').delete().eq('id', editando.id)
    if (error) { toast.error('No se pudo eliminar'); return }
    setEditando(null)
    await recargar()
  }

  const entrada = (k: keyof typeof VACIA, etiqueta: string, tipo = 'text') => (
    <label className="block space-y-1 text-xs font-medium text-gray-600">{etiqueta}
      <input type={tipo} min={tipo === 'number' ? 0 : undefined} step="any" value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} className={campo} />
    </label>
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {TEXTOS.map(t => <Declaracion key={t.clave} {...t} actual={textos.find(x => x.clave === t.clave)} recargar={recargar} />)}
      </div>
      <Panel icono="meta" titulo="Metas 2027" detalle="Actualicen cuánto llevan cada vez que avancen"
        extra={<Button onClick={() => abrir('nueva')}><Ic n="mas" /> Agregar meta</Button>}>
        {metas.length === 0 ? <p className="text-sm text-gray-500">Todavía no hay metas.</p> : (
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">{metas.map(m => <BarraMetaEmpresa key={m.id} meta={m} onEditar={() => abrir(m)} />)}</div>
        )}
      </Panel>

      <Dialog open={editando !== null} onOpenChange={v => !v && setEditando(null)}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader><DialogTitle>{editando === 'nueva' ? 'Nueva meta' : 'Editar meta'}</DialogTitle></DialogHeader>
          <form onSubmit={guardar} className="space-y-3">
            {entrada('titulo', 'Meta *')}
            <label className="block space-y-1 text-xs font-medium text-gray-600">Área
              <select value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} className={campo}>{AREAS.map(a => <option key={a}>{a}</option>)}</select>
            </label>
            <div className="grid grid-cols-3 gap-3">{entrada('objetivo', 'Queremos *', 'number')}{entrada('avance', 'Llevamos', 'number')}{entrada('unidad', 'Unidad')}</div>
            <div className="grid grid-cols-2 gap-3">{entrada('fecha_limite', 'Para cuándo', 'date')}{entrada('responsable', 'Responsable')}</div>
            <DialogFooter>
              {editando !== 'nueva' && <Button type="button" variant="ghost" className="text-red-700 sm:mr-auto" onClick={eliminar}>{confirmar ? 'Toca otra vez para eliminar' : 'Eliminar'}</Button>}
              <Button type="button" variant="outline" onClick={() => setEditando(null)}>Cancelar</Button>
              <Button type="submit">Guardar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Declaracion({ clave, titulo, icono, actual, recargar }: { clave: Texto['clave']; titulo: string; icono: NombreIcono; actual?: Texto; recargar: () => Promise<void> }) {
  const [texto, setTexto] = useState<string | null>(null)

  async function guardar() {
    const { error } = await db().from('plan_empresa').upsert({ clave, texto: (texto ?? '').trim(), borrador: false, updated_at: new Date().toISOString() })
    if (error) { toast.error('No se pudo guardar'); return }
    setTexto(null)
    await recargar()
  }

  return (
    <Panel icono={icono} titulo={titulo} detalle={actual?.borrador ? 'Borrador propuesto: cámbienlo por sus palabras' : undefined}>
      {texto === null ? (
        <>
          <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line text-tinta">{actual?.texto || 'Sin escribir todavía.'}</p>
          <Button variant="outline" className="mt-4" onClick={() => setTexto(actual?.texto ?? '')}><Ic n="editar" /> Editar</Button>
        </>
      ) : (
        <>
          <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={6} aria-label={titulo} className={`${campo} h-auto py-2`} />
          <div className="mt-3 flex gap-2"><Button onClick={guardar}>Guardar</Button><Button variant="outline" onClick={() => setTexto(null)}>Cancelar</Button></div>
        </>
      )}
    </Panel>
  )
}
