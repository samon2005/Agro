'use client'

import { useEffect, useState } from 'react'

/**
 * El número sube desde cero al aparecer («2.998», «-$ 700 mil», «93,5 %»).
 * Si el navegador no anima (o se pidió menos movimiento), se ve el valor tal cual.
 */
export default function NumeroAnimado({ texto, ms = 900 }: { texto: string; ms?: number }) {
  const [avance, setAvance] = useState(1)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cuadro = 0
    let inicio: number | null = null
    const paso = (t: number) => {
      inicio ??= t
      const x = Math.min(1, (t - inicio) / ms)
      setAvance(1 - (1 - x) ** 3)
      if (x < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
  }, [texto, ms])

  if (avance >= 1) return <>{texto}</>
  const num = texto.match(/\d[\d.]*(,\d+)?/)
  if (!num) return <>{texto}</>
  const decimales = num[1] ? num[1].length - 1 : 0
  const final = Number(num[0].replace(/\./g, '').replace(',', '.'))
  const ahora = (final * avance).toLocaleString('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
  return <>{texto.replace(num[0], ahora)}</>
}
