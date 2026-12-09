'use client'

import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DEPARTAMENTOS, MUNICIPIOS } from '@/lib/municipios'

/**
 * La ubicación de la finca (CB-68): primero el departamento y luego solo sus
 * municipios, de la lista del DANE. Al cambiar el departamento, el municipio se
 * borra. Lo usan Crear la finca y Datos de la finca, en todas las especies.
 * `escrito` es lo que una finca antigua tenía a mano y no está en la lista.
 */
export default function UbicacionFinca({ departamento, municipio, onChange, escrito }: {
  departamento: string
  municipio: string
  onChange: (v: { departamento: string; municipio: string }) => void
  escrito?: string | null
}) {
  const municipios = departamento ? MUNICIPIOS[departamento] ?? [] : []
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Departamento *</Label>
          <Select value={departamento} onValueChange={(v: string | null) => onChange({ departamento: v ?? '', municipio: v === departamento ? municipio : '' })}
            items={Object.fromEntries(DEPARTAMENTOS.map(d => [d, d]))}>
            <SelectTrigger className="w-full" aria-label="Departamento"><SelectValue placeholder="Elegir" /></SelectTrigger>
            <SelectContent>{DEPARTAMENTOS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Municipio *</Label>
          <Select value={municipio} disabled={!departamento} onValueChange={(v: string | null) => onChange({ departamento, municipio: v ?? '' })}
            items={Object.fromEntries(municipios.map(m => [m, m]))}>
            <SelectTrigger className="w-full" aria-label="Municipio"><SelectValue placeholder={departamento ? 'Elegir' : 'Primero el departamento'} /></SelectTrigger>
            <SelectContent>{municipios.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      {escrito && <p className="text-xs text-amber-700">Hoy dice “{escrito}”. Elige el departamento y el municipio de la lista.</p>}
    </div>
  )
}
