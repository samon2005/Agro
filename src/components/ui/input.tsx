"use client"

import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"
import { aNumeroCrudoEditando, conMiles } from "@/lib/numeros"

const CLASES =
  "h-9 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-1 text-base text-gray-900 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-green-500 focus-visible:ring-3 focus-visible:ring-green-500/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 aria-invalid:border-red-500 aria-invalid:ring-3 aria-invalid:ring-red-500/15 md:text-sm"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  // CB-17: los campos de cantidad muestran el punto de miles (y la coma
  // decimal) mientras se escribe. Al formulario le llega el número crudo
  // ("12500.5"), así que nada cambia en cómo se guarda.
  if (type === "number" && props.value !== undefined && props.onChange) {
    return <InputCantidad className={className} {...props} />
  }
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(CLASES, className)}
      {...props}
    />
  )
}

function InputCantidad({ className, value, onChange, min, max, step, ...props }: React.ComponentProps<"input">) {
  const ref = React.useRef<HTMLInputElement | null>(null)
  // Cuántos dígitos (y coma) quedaban a la derecha del cursor, para dejarlo en su sitio
  const derecha = React.useRef<number | null>(null)
  const crudo = value == null ? "" : String(value)
  const visible = conMiles(crudo)

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el || derecha.current == null || document.activeElement !== el) return
    let quedan = derecha.current
    let pos = visible.length
    while (pos > 0 && quedan > 0) {
      if (/[\d,]/.test(visible[pos - 1])) quedan--
      pos--
    }
    el.setSelectionRange(pos, pos)
    derecha.current = null
  }, [visible])

  void min; void max; void step
  return (
    <InputPrimitive
      {...props}
      ref={ref}
      type="text"
      inputMode="decimal"
      data-slot="input"
      className={cn(CLASES, className)}
      value={visible}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
        const texto = e.target.value
        const cursor = e.target.selectionStart ?? texto.length
        derecha.current = texto.slice(cursor).replace(/[^\d,]/g, "").length
        const nuevo = aNumeroCrudoEditando(texto, visible)
        // El formulario recibe el número sin puntos, como lo daba un campo numérico
        const conCrudo = (el: HTMLInputElement) => new Proxy(el, {
          get: (t, k) => {
            if (k === "value") return nuevo
            if (k === "valueAsNumber") return nuevo === "" ? NaN : Number(nuevo)
            const v = Reflect.get(t, k)
            return typeof v === "function" ? v.bind(t) : v
          },
        })
        onChange?.(Object.assign(Object.create(e), { target: conCrudo(e.target), currentTarget: conCrudo(e.currentTarget) }))
      }}
    />
  )
}

export { Input }
