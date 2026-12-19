'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Ic } from '@/components/ui/icon'
import { campo, db, ETAPAS, fecha, mil, type Prospecto } from './tipos'

const VACIO = { nombre: '', finca: '', telefono: '', correo: '', municipio: '', especie: '', animales: '', etapa: 'nuevo', siguiente: '', fecha_siguiente: '', responsable: '', notas: '' }
type Formulario = typeof VACIO

export default function VistaProspectos({ prospectos, recargar }: { prospectos: Prospecto[]; recargar: () => Promise<void> }) {
  const [editando, setEditando] = useState<Prospecto | 'nuevo' | null>(null)
  const [form, setForm] = useState<Formulario>(VACIO)
  const [guardando, setGuardando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [etapa, setEtapa] = useState('')

  function abrir(p: Prospecto | 'nuevo') {
    setConfirmar(false)
    setForm(p === 'nuevo' ? VACIO : Object.fromEntries(Object.keys(VACIO).map(k => [k, String(p[k as keyof Prospecto] ?? '')])) as Formulario)
    setEditando(p)
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nombre.trim()) { toast.error('Escribe el nombre'); return }
    setGuardando(true)
    const fila = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
    const datos = { ...fila, etapa: form.etapa, animales: form.animales ? Math.round(Number(form.animales)) : null }
    const { error } = editando !== 'nuevo' && editando
      ? await db().from('prospectos').update(datos).eq('id', editando.id)
      : await db().from('prospectos').insert(datos)
    setGuardando(false)
    if (error) { toast.error('No se pudo guardar'); return }
    setEditando(null)
    await recargar()
  }

  async function mover(p: Prospecto, nueva: string) {
    const { error } = await db().from('prospectos').update({ etapa: nueva }).eq('id', p.id)
    if (error) { toast.error('No se pudo mover'); return }
    await recargar()
  }

  async function eliminar() {
    if (!editando || editando === 'nuevo') return
    if (!confirmar) { setConfirmar(true); return }
    const { error } = await db().from('prospectos').delete().eq('id', editando.id)
    if (error) { toast.error('No se pudo eliminar'); return }
    setEditando(null)
    await recargar()
  }

  const texto = (k: keyof Formulario, etiqueta: string, tipo = 'text') => (
    <label className="block space-y-1 text-xs font-medium text-gray-600">{etiqueta}
      <input type={tipo} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} className={campo} />
    </label>
  )
  const lista = prospectos.filter(p => !etapa || p.etapa === etapa)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => abrir('nuevo')}><Ic n="mas" /> Agregar prospecto</Button>
        <select value={etapa} onChange={e => setEtapa(e.target.value)} aria-label="Filtrar por etapa" className={`${campo} w-56`}>
          <option value="">Todas las etapas ({prospectos.length})</option>
          {ETAPAS.map(e => <option key={e.id} value={e.id}>{e.texto} ({prospectos.filter(p => p.etapa === e.id).length})</option>)}
        </select>
      </div>
      {lista.length === 0 ? <p className="superficie rounded-3xl p-6 text-sm text-gray-500">No hay prospectos aquí todavía.</p> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lista.map(p => (
            <article key={p.id} className="superficie flex flex-col gap-3 rounded-3xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold break-words text-tinta">{p.nombre}</h3>
                  <p className="text-xs text-gray-500">{[p.finca, p.municipio, p.especie, p.animales != null ? `${mil(p.animales)} animales` : null].filter(Boolean).join(' · ') || 'Sin datos de la finca'}</p>
                </div>
                <button type="button" onClick={() => abrir(p)} aria-label={`Editar ${p.nombre}`} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-50 text-monte ring-1 ring-black/5 hover:bg-white"><Ic n="editar" /></button>
              </div>
              {(p.telefono || p.correo) && (
                <p className="flex flex-wrap gap-x-3 text-sm">
                  {p.telefono && <a href={`https://wa.me/57${p.telefono.replace(/\D/g, '').replace(/^57/, '')}`} target="_blank" rel="noreferrer" className="font-medium text-monte hover:underline">{p.telefono}</a>}
                  {p.correo && <a href={`mailto:${p.correo}`} className="break-all text-gray-600 hover:underline">{p.correo}</a>}
                </p>
              )}
              {p.siguiente && <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-tinta">{p.siguiente}{p.fecha_siguiente ? <span className="block text-xs text-gray-500">{fecha(p.fecha_siguiente)}{p.responsable ? ` · ${p.responsable}` : ''}</span> : null}</p>}
              {p.notas && <p className="text-xs text-gray-500">{p.notas}</p>}
              <select value={p.etapa} onChange={e => mover(p, e.target.value)} aria-label={`Etapa de ${p.nombre}`} className={`${campo} mt-auto`}>
                {ETAPAS.map(e => <option key={e.id} value={e.id}>{e.texto}</option>)}
              </select>
            </article>
          ))}
        </div>
      )}

      <Dialog open={editando !== null} onOpenChange={v => !v && setEditando(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle>{editando === 'nuevo' ? 'Nuevo prospecto' : 'Editar prospecto'}</DialogTitle></DialogHeader>
          <form onSubmit={guardar} className="space-y-3">
            {texto('nombre', 'Nombre de la persona *')}
            <div className="grid gap-3 sm:grid-cols-2">
              {texto('finca', 'Finca')}{texto('municipio', 'Municipio')}
              {texto('telefono', 'Celular (WhatsApp)', 'tel')}{texto('correo', 'Correo', 'email')}
              {texto('especie', 'Qué tiene (aves, cerdos…)')}{texto('animales', 'Cuántos animales', 'number')}
            </div>
            <label className="block space-y-1 text-xs font-medium text-gray-600">Etapa
              <select value={form.etapa} onChange={e => setForm(f => ({ ...f, etapa: e.target.value }))} className={campo}>
                {ETAPAS.map(e => <option key={e.id} value={e.id}>{e.texto}</option>)}
              </select>
            </label>
            {texto('siguiente', 'Próximo paso')}
            <div className="grid gap-3 sm:grid-cols-2">{texto('fecha_siguiente', 'Para cuándo', 'date')}{texto('responsable', 'Quién lo hace')}</div>
            {texto('notas', 'Notas')}
            <DialogFooter>
              {editando !== 'nuevo' && <Button type="button" variant="ghost" className="text-red-700 sm:mr-auto" onClick={eliminar}>{confirmar ? 'Toca otra vez para eliminar' : 'Eliminar'}</Button>}
              <Button type="button" variant="outline" onClick={() => setEditando(null)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
