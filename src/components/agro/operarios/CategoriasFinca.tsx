'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { SECCIONES_CATEGORIA, ROLES_ASIGNABLES, type Seccion } from '@/lib/roles'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Categorías propias de la finca (CB-11): un nombre (Aseador, Vacunador…) y las
 * pantallas que ve. Para todo lo demás la persona es Operario: nunca ve la plata.
 * Viven en categorias_finca (migración 099).
 */
export type Categoria = { id: string; nombre: string; secciones: Seccion[] }

/** Valor de la lista "Rol de la finca" para una categoría */
export const valorCategoria = (id: string) => `cat:${id}`
export const idDeValor = (v: string) => (v.startsWith('cat:') ? v.slice(4) : null)
export const NUEVA_CATEGORIA = '__nueva__'

export function useCategorias(fincaId: string | null | undefined) {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!fincaId) return
    let vigente = true
    dbGenerico(createClient()).from('categorias_finca').select('id, nombre, secciones').eq('finca_id', fincaId).order('nombre')
      .then(({ data }) => { if (vigente) setCategorias((data ?? []) as Categoria[]) })
    return () => { vigente = false }
  }, [fincaId, version])
  const recargar = useCallback(() => setVersion(v => v + 1), [])
  return { categorias, recargar }
}

/** Las opciones de la lista "Rol de la finca": los roles y, debajo, las categorías */
export function OpcionesRol({ categorias, conNueva }: { categorias: Categoria[]; conNueva?: boolean }) {
  return (
    <>
      <optgroup label="Roles">
        {ROLES_ASIGNABLES.map(r => <option key={r.v} value={r.v}>{r.t}</option>)}
      </optgroup>
      {(categorias.length > 0 || conNueva) && (
        <optgroup label="Categorías de la finca">
          {categorias.map(c => <option key={c.id} value={valorCategoria(c.id)}>{c.nombre}</option>)}
          {conNueva && <option value={NUEVA_CATEGORIA}>+ Nueva categoría…</option>}
        </optgroup>
      )}
    </>
  )
}

export function NuevaCategoriaModal({ open, fincaId, categorias, onClose, onCreada }: {
  open: boolean
  fincaId: string
  categorias: Categoria[]
  onClose: () => void
  onCreada: (c: Categoria) => void
}) {
  const [nombre, setNombre] = useState('')
  const [secciones, setSecciones] = useState<Seccion[]>(['misTareas'])
  const [guardando, setGuardando] = useState(false)

  function alternar(s: Seccion) {
    setSecciones(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  async function guardar() {
    const n = nombre.trim()
    if (!n) { toast.error('Ponle un nombre a la categoría'); return }
    const repetida = categorias.some(c => c.nombre.trim().toLowerCase() === n.toLowerCase())
      || ROLES_ASIGNABLES.some(r => r.t.toLowerCase() === n.toLowerCase())
    if (repetida) { toast.error(`Ya hay una categoría o un rol que se llama ${n}`); return }
    if (secciones.length === 0) { toast.error('Marca al menos una pantalla'); return }
    setGuardando(true)
    const { data, error } = await dbGenerico(createClient()).from('categorias_finca')
      .insert({ finca_id: fincaId, nombre: n, secciones }).select('id, nombre, secciones').single()
    setGuardando(false)
    if (error || !data) { toast.error(error?.code === '23505' ? `Ya hay una categoría que se llama ${n}` : 'No se pudo crear la categoría'); return }
    toast.success(`Categoría ${n} creada`)
    setNombre(''); setSecciones(['misTareas'])
    onCreada(data as Categoria)
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva categoría</DialogTitle>
          <p className="text-sm text-gray-500">
            Un cargo propio de la finca. Quien la tenga solo ve las pantallas que marques; para lo demás es Operario y nunca ve la plata.
          </p>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="nombre-categoria">Nombre</Label>
            <Input id="nombre-categoria" placeholder="Ej: Aseador" maxLength={40} value={nombre} onChange={e => setNombre(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Pantallas que ve</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {SECCIONES_CATEGORIA.map(s => (
                <label key={s.v} className="flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 px-2 py-1.5 text-sm">
                  <input type="checkbox" className="size-4 accent-green-700" checked={secciones.includes(s.v)} onChange={() => alternar(s.v)} />
                  {s.t}
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={guardar} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">
            {guardando ? 'Creando…' : 'Crear categoría'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Las categorías de la finca, con lo que ve cada una y cuántas personas la tienen */
export function ListaCategorias({ categorias, personasPorCategoria, onBorrada }: {
  categorias: Categoria[]
  personasPorCategoria: Record<string, number>
  onBorrada: () => void
}) {
  if (categorias.length === 0) return null
  async function borrar(c: Categoria) {
    if ((personasPorCategoria[c.id] ?? 0) > 0) {
      toast.error(`${c.nombre} tiene personas: pásalas a otro rol o categoría antes de borrarla`)
      return
    }
    if (!confirm(`¿Borrar la categoría ${c.nombre}?`)) return
    const { error } = await dbGenerico(createClient()).from('categorias_finca').delete().eq('id', c.id)
    if (error) { toast.error(error.code === '23503' ? `${c.nombre} tiene personas: pásalas a otro rol antes de borrarla` : 'No se pudo borrar'); return }
    toast.success('Categoría borrada')
    onBorrada()
  }
  const nombreSeccion = (s: Seccion) => SECCIONES_CATEGORIA.find(x => x.v === s)?.t ?? s
  return (
    <div className="border-t border-gray-100 px-4 py-3">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">Categorías de la finca</p>
      <ul className="space-y-1">
        {categorias.map(c => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              <span className="font-medium text-gray-800">{c.nombre}</span>
              <span className="text-gray-500"> · ve {c.secciones.map(nombreSeccion).join(', ')} · {personasPorCategoria[c.id] ?? 0} persona{(personasPorCategoria[c.id] ?? 0) === 1 ? '' : 's'}</span>
            </span>
            <button type="button" onClick={() => borrar(c)} className="text-xs text-red-600 hover:underline">Borrar</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
