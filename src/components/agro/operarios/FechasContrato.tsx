import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { duracionContrato } from '@/lib/desempeno'

/** Las dos fechas de un contrato a término fijo y lo que dura (CB-61) */
export default function FechasContrato({ inicio, fin, onInicio, onFin }: {
  inicio: string
  fin: string
  onInicio: (v: string) => void
  onFin: (v: string) => void
}) {
  const alReves = inicio !== '' && fin !== '' && inicio > fin
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label htmlFor="inicio-contrato">Fecha de inicio *</Label>
        <Input id="inicio-contrato" type="date" value={inicio} onChange={e => onInicio(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="fin-contrato">Fecha de fin *</Label>
        <Input id="fin-contrato" type="date" value={fin} onChange={e => onFin(e.target.value)} />
      </div>
      {inicio && fin && (
        <p className={`col-span-2 text-xs ${alReves ? 'text-red-700' : 'text-gray-500'}`}>
          {alReves ? 'La fecha de inicio no puede ser después de la fecha de fin' : `Dura ${duracionContrato(inicio, fin)}`}
        </p>
      )}
    </div>
  )
}
