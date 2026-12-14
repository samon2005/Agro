'use client'

import { Input } from '@/components/ui/input'
import { horaAmPm, leerHora } from '@/lib/desempeno'

/**
 * CB-105: la hora de un turno como texto. Antes era el campo de hora del
 * navegador, que en formato de 12 horas solo acepta de 1 a 12 en la hora: al
 * escribir "20" tomaba el 2 y luego el 0, y al pegar no entraba nada. Ahora se
 * escribe o se pega lo que sea ("20", "20:30", "8 pm") y al salir del campo
 * queda "8:00 pm". Lo que no es una hora se avisa debajo.
 */
export default function HoraTurno({ id, value, onChange, placeholder }: {
  id?: string
  value: string
  onChange: (texto: string) => void
  placeholder?: string
}) {
  const leida = leerHora(value)
  const invalida = value.trim() !== '' && leida == null
  return (
    <div className="space-y-1">
      <Input
        id={id}
        inputMode="text"
        autoComplete="off"
        placeholder={placeholder ?? 'Ej: 6:00 am o 18'}
        value={value}
        aria-invalid={invalida || undefined}
        onChange={e => onChange(e.target.value)}
        onPaste={e => {
          // Lo pegado se limpia (espacios, saltos de línea) y se pasa a am/pm de una vez
          const texto = e.clipboardData.getData('text').trim()
          const h = leerHora(texto)
          if (h) { e.preventDefault(); onChange(horaAmPm(h)) }
        }}
        onBlur={() => { if (leida) onChange(horaAmPm(leida)) }}
      />
      {invalida
        ? <p className="text-xs text-red-600">Escribe una hora válida, de 0 a 23</p>
        : leida && horaAmPm(leida) !== value.trim() && <p className="text-xs text-gray-500">= {horaAmPm(leida)}</p>}
    </div>
  )
}
