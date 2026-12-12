import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { duracionContrato } from '@/lib/desempeno'

/**
 * La fecha de inicio del trabajo, que piden todos los contratos (CB-89), y en el
 * término fijo además la de fin y lo que dura (CB-61). El inicio es el día en que la
 * persona empezó o empieza a trabajar, no el día en que se registró en la app.
 */
export default function FechasContrato({ inicio, fin, onInicio, onFin, conFin }: {
  inicio: string
  fin: string
  onInicio: (v: string) => void
  onFin: (v: string) => void
  /** Término fijo: también la fecha de fin */
  conFin: boolean
}) {
  const alReves = conFin && inicio !== '' && fin !== '' && inicio > fin
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label htmlFor="inicio-contrato">Fecha de inicio del trabajo *</Label>
        <Input id="inicio-contrato" type="date" value={inicio} onChange={e => onInicio(e.target.value)} />
      </div>
      {conFin && (
        <div className="space-y-1">
          <Label htmlFor="fin-contrato">Fecha de fin *</Label>
          <Input id="fin-contrato" type="date" value={fin} onChange={e => onFin(e.target.value)} />
        </div>
      )}
      {conFin && inicio && fin && (
        <p className={`col-span-2 text-xs ${alReves ? 'text-red-700' : 'text-gray-500'}`}>
          {alReves ? 'La fecha de inicio no puede ser después de la fecha de fin' : `Dura ${duracionContrato(inicio, fin)}`}
        </p>
      )}
    </div>
  )
}
