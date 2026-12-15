'use client'

import { Input } from '@/components/ui/input'
import { horaAmPm, leerHora } from '@/lib/desempeno'

/**
 * La hora de un turno (CB-106): campo de hora del navegador, con su selector en el
 * computador y el reloj del teléfono en el celular. El valor es "HH:MM".
 * De CB-105 queda solo el pegado: lo que se pega ("20", "8 pm", " 20:30\n") se lee
 * y queda como hora; el campo de hora no lo acepta por sí solo. Debajo se ve la
 * hora con am o pm, aunque el navegador la muestre en 24 horas.
 */
export default function HoraTurno({ id, value, onChange }: {
  id?: string
  /** "HH:MM" o vacío */
  value: string
  onChange: (hora: string) => void
}) {
  return (
    <div className="space-y-1">
      <Input
        id={id}
        type="time"
        step={60}
        value={value}
        onChange={e => onChange(e.target.value)}
        onPaste={e => {
          const h = leerHora(e.clipboardData.getData('text').trim())
          e.preventDefault()
          if (h) onChange(h)
        }}
      />
      {value && <p className="text-xs text-gray-500">{horaAmPm(value)}</p>}
    </div>
  )
}
