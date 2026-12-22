import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export type GalponElegible = { id: string; nombre: string; aves_actuales: number }

/** El galpón, cuando el registro se hace desde Bioseguridad y no desde el galpón mismo (CB-161) */
export default function CampoGalpon({ galpones, value, onChange }: { galpones: GalponElegible[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="space-y-1">
      <Label>Galpón *</Label>
      <Select value={value} onValueChange={v => onChange(v ?? '')} items={Object.fromEntries(galpones.map(g => [g.id, g.nombre]))}>
        <SelectTrigger className="w-full"><SelectValue placeholder={galpones.length ? 'Elige el galpón' : 'No hay galpones con aves'} /></SelectTrigger>
        <SelectContent>
          {galpones.map(g => <SelectItem key={g.id} value={g.id}>{g.nombre} · {g.aves_actuales.toLocaleString('es-CO')} aves</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}
