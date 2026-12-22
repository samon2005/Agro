'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { hoyLocal } from '@/lib/fechas'
import { avisarCambioVacunas, compararEsquema, normalizarVacuna, useVacunasFinca, type VacunaFinca } from '@/lib/vacunas'
import type { Database } from '@/types/database'
import { BotonMasVacuna, FormAgregarVacuna } from './AgregarVacuna'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']

const fecha = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * CB-74: en Sanitario → Esquema de Vacunación, cuántas vacunas del esquema de la finca
 * tiene el lote, cuáles faltan y cuándo tocan. Se actualiza al registrar vacunas.
 * El botón abre el esquema: lo cambian el Zootecnista, el Administrador (y el
 * Dueño) y el Asesor; los demás solo lo ven.
 */
export function ResumenEsquemaVacunacion({ lote, aplicadas, puedeDefinir }: {
  lote: LoteAves
  aplicadas: { vacuna: string; fecha_aplicacion: string }[]
  puedeDefinir: boolean
}) {
  const { vacunas, guardada, cargando, recargar } = useVacunasFinca(lote.finca_id)
  const [abierto, setAbierto] = useState(false)
  if (cargando) return null
  const cerrado = !!lote.fecha_fin || lote.estado === 'cerrado' || lote.estado === 'vendido'
  const r = compararEsquema(vacunas, aplicadas, lote, hoyLocal())
  const faltan = r.filas.filter(f => f.estado !== 'aplicada')

  return (
    <div className="superficie rounded-xl p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-gray-900"><Ic n="vacuna" /> Esquema de vacunación</p>
          {r.total === 0 ? (
            <p className="text-xs text-gray-500">La finca todavía no tiene esquema. {puedeDefinir ? 'Defínelo para saber qué vacunas faltan.' : 'Lo define el Zootecnista o el Administrador.'}</p>
          ) : lote.aves_actuales <= 0 || cerrado ? (
            <p className="text-xs text-gray-500">{r.aplicadas} de {r.total} aplicadas. {cerrado ? 'El lote está cerrado: no cuenta como pendiente.' : 'El galpón no tiene aves.'}</p>
          ) : (
            <p className="text-xs text-gray-700">
              <strong>{r.aplicadas} de {r.total} aplicadas</strong>
              {faltan.length > 0 ? <> · faltan {faltan.length}: {faltan.map(f => f.nombre).join(', ')}</> : ' · completo'}
            </p>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => setAbierto(true)}>{!puedeDefinir ? 'Ver esquema' : guardada && vacunas.some(v => v.en_esquema) ? 'Editar esquema' : 'Definir esquema'}</Button>
      </div>
      {r.total > 0 && !cerrado && lote.aves_actuales > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {r.filas.map(f => (
            <li key={f.nombre} className={cn('rounded-full border px-2 py-0.5 text-xs',
              f.estado === 'aplicada' ? 'border-green-200 bg-green-50 text-green-800'
                : f.estado === 'atrasada' ? 'border-red-200 bg-red-50 text-red-700'
                : f.estado === 'toca' ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-gray-200 bg-white text-gray-600')}>
              {f.estado === 'aplicada' ? '✓ ' : ''}{f.nombre}
              {f.estado === 'aplicada' && f.fecha ? ` · ${fecha(f.fecha)}${f.alLlegar ? ' (al llegar)' : ''}`
                : f.estado === 'toca' ? ' · Toca ahora' : f.estado === 'atrasada' ? ` · Atrasada (semana ${f.semana_vida})`
                : f.semana_vida != null ? ` · semana ${f.semana_vida}` : ''}
            </li>
          ))}
        </ul>
      )}
      {r.sinClasificar.length > 0 && (
        <p className="mt-2 text-xs text-gray-500">
          Sin clasificar: {r.sinClasificar.join(', ')}. {puedeDefinir ? 'Edita la vacuna en Bioseguridad y elige su nombre de la lista, o agrégala a la lista.' : ''}
        </p>
      )}
      {abierto && <EsquemaModal fincaId={lote.finca_id} vacunas={vacunas} guardada={guardada} soloLectura={!puedeDefinir}
        onClose={() => setAbierto(false)} onGuardado={recargar} />}
    </div>
  )
}

export function EsquemaModal({ fincaId, vacunas, guardada, soloLectura, onClose, onGuardado }: {
  fincaId: string; vacunas: VacunaFinca[]; guardada: boolean; soloLectura: boolean; onClose: () => void; onGuardado: () => void
}) {
  const [lista, setLista] = useState<(VacunaFinca & { semana: string })[]>(() =>
    vacunas.map(v => ({ ...v, semana: v.semana_vida != null ? String(v.semana_vida) : '' })))
  const [agregando, setAgregando] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const mover = (i: number, d: -1 | 1) => setLista(l => {
    const j = i + d
    if (j < 0 || j >= l.length) return l
    const c = [...l];[c[i], c[j]] = [c[j], c[i]]; return c
  })
  const cambiar = (i: number, cambio: Partial<VacunaFinca & { semana: string }>) => setLista(l => l.map((v, k) => k === i ? { ...v, ...cambio } : v))
  // CB-81: la vacuna nueva queda al final de la lista; se guarda con "Guardar esquema"
  function agregar(nombre: string, semana: number | null, enEsquema: boolean): string | null {
    const n = nombre.trim()
    if (!n) return 'Escribe el nombre de la vacuna'
    if (lista.some(v => normalizarVacuna(v.nombre) === normalizarVacuna(n))) return 'Esa vacuna ya está en la lista'
    setLista(l => [...l, { nombre: n, orden: l.length, en_esquema: enEsquema, semana_vida: semana, semana: semana != null ? String(semana) : '' }])
    setAgregando(false)
    return null
  }

  async function guardar() {
    const semanaMala = lista.find(v => v.semana.trim() !== '' && !(Number(v.semana) >= 0 && Number(v.semana) <= 120))
    if (semanaMala) { toast.error(`La semana de ${semanaMala.nombre} debe ir de 0 a 120`); return }
    setGuardando(true)
    const db = dbGenerico(createClient())
    const filas = lista.map((v, i) => ({ nombre: v.nombre.trim(), orden: i, en_esquema: v.en_esquema,
      semana_vida: v.semana.trim() === '' ? null : Math.round(Number(v.semana)), finca_id: fincaId }))
    const conId = lista.map((v, i) => ({ id: v.id, ...filas[i] })).filter(v => v.id)
    const sinId = lista.map((v, i) => ({ id: v.id, ...filas[i] })).filter(v => !v.id).map(({ id: _, ...v }) => { void _; return v })
    const quitadas = guardada ? vacunas.filter(v => v.id && !lista.some(l => l.id === v.id)).map(v => v.id!) : []
    const errores = [
      ...(await Promise.all(conId.map(v => db.from('vacunas_finca').update({ nombre: v.nombre, orden: v.orden, en_esquema: v.en_esquema, semana_vida: v.semana_vida }).eq('id', v.id!)))).map(r => r.error),
      sinId.length ? (await db.from('vacunas_finca').insert(sinId)).error : null,
      quitadas.length ? (await db.from('vacunas_finca').delete().in('id', quitadas)).error : null,
    ].filter(Boolean)
    setGuardando(false)
    if (errores.length) { toast.error('No se pudo guardar el esquema'); return }
    toast.success('Esquema de vacunación guardado')
    avisarCambioVacunas()
    onGuardado()
    onClose()
  }

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle><Ic n="vacuna" /> Esquema de vacunación de la finca</DialogTitle>
          <p className="text-sm text-gray-500">
            {soloLectura ? 'Las vacunas que deben tener las aves de la finca. Lo cambian el Zootecnista, el Administrador y el Asesor.'
              : 'Marca las vacunas que deben tener las aves de la finca. La semana de vida es opcional: con ella se avisa cuándo toca.'}
          </p>
        </DialogHeader>
        <ol className="space-y-1.5">
          {lista.map((v, i) => (
            <li key={v.id ?? `n-${v.nombre}`} className="flex items-center gap-2 rounded-lg border border-gray-200 px-2 py-1.5">
              <input type="checkbox" checked={v.en_esquema} disabled={soloLectura} aria-label={`${v.nombre} en el esquema`}
                onChange={e => cambiar(i, { en_esquema: e.target.checked })} />
              <span className="min-w-0 flex-1 truncate text-sm">{v.nombre}</span>
              <label className="flex items-center gap-1 text-xs text-gray-500">
                Semana
                <Input type="number" min="0" max="120" className="h-7 w-16" placeholder="—" disabled={soloLectura || !v.en_esquema}
                  value={v.semana} onChange={e => cambiar(i, { semana: e.target.value })} />
              </label>
              {!soloLectura && (
                <span className="flex">
                  <button type="button" className="px-1 text-gray-400 hover:text-gray-800 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                  <button type="button" className="px-1 text-gray-400 hover:text-gray-800 disabled:opacity-30" disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
                  <button type="button" className="px-1 text-gray-400 hover:text-red-700" onClick={() => setLista(l => l.filter((_, k) => k !== i))} aria-label={`Quitar ${v.nombre}`}><Ic n="borrar" /></button>
                </span>
              )}
            </li>
          ))}
        </ol>
        {!soloLectura && (agregando
          ? <FormAgregarVacuna conEsquema onAgregar={agregar} onCancelar={() => setAgregando(false)} />
          : <div><BotonMasVacuna onClick={() => setAgregando(true)} /></div>)}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{soloLectura ? 'Cerrar' : 'Cancelar'}</Button>
          {!soloLectura && <Button type="button" onClick={guardar} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">{guardando ? 'Guardando…' : 'Guardar esquema'}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
