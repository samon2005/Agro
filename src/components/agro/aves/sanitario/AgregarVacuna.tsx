'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Ic } from '@/components/ui/icon'

/**
 * CB-81: el botón + al final de las vacunas. Pide el nombre y, si se quiere, la
 * semana de vida. Lo ven solo quienes definen el esquema.
 */
export function BotonMasVacuna({ onClick, chip = false }: { onClick: () => void; chip?: boolean }) {
  // CB-85: con texto y en verde, para que se vea sin buscarlo
  return (
    <button type="button" onClick={onClick}
      className={chip
        ? 'rounded-full border border-dashed border-green-600 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800 hover:bg-green-100'
        : 'flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-green-600 bg-green-50 px-3 py-2 text-sm font-medium text-green-800 hover:bg-green-100'}>
      <Ic n="mas" /> Agregar vacuna
    </button>
  )
}

export function FormAgregarVacuna({ conEsquema, onAgregar, onCancelar }: {
  /** En el esquema se elige si entra marcada; desde Registrar vacuna queda solo en la lista */
  conEsquema: boolean
  onAgregar: (nombre: string, semana: number | null, enEsquema: boolean) => Promise<string | null> | string | null
  onCancelar: () => void
}) {
  const [nombre, setNombre] = useState('')
  const [semana, setSemana] = useState('')
  const [enEsquema, setEnEsquema] = useState(true)
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    const s = semana.trim()
    if (s !== '' && !(Number(s) >= 0 && Number(s) <= 120)) { toast.error('La semana debe ir de 0 a 120'); return }
    setGuardando(true)
    const error = await onAgregar(nombre, s === '' ? null : Math.round(Number(s)), conEsquema && enEsquema)
    setGuardando(false)
    if (error) toast.error(error)
  }

  return (
    <div className="space-y-2 rounded-lg border border-green-200 bg-green-50/50 p-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-40 flex-1 space-y-0.5 text-xs text-gray-600">
          Nombre de la vacuna
          <Input autoFocus placeholder="Ej: Coriza infecciosa" value={nombre} onChange={e => setNombre(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); guardar() } }} />
        </label>
        <label className="w-24 space-y-0.5 text-xs text-gray-600">
          Semana <span className="text-gray-400">(opcional)</span>
          <Input type="number" min="0" max="120" placeholder="—" value={semana} onChange={e => setSemana(e.target.value)} />
        </label>
      </div>
      {conEsquema && (
        <label className="flex items-center gap-1.5 text-xs text-gray-600">
          <input type="checkbox" checked={enEsquema} onChange={e => setEnEsquema(e.target.checked)} /> Va en el esquema
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onCancelar}>Cancelar</Button>
        <Button type="button" size="sm" disabled={guardando || !nombre.trim()} onClick={guardar} className="bg-green-700 text-white hover:bg-green-800">
          {guardando ? 'Guardando…' : 'Agregar'}
        </Button>
      </div>
    </div>
  )
}
