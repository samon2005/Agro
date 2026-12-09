/**
 * Números en formato colombiano (CB-17): punto de miles y millones, coma
 * decimal. Sirve para lo que se muestra y para los campos donde se escribe una
 * cantidad. No se usa para años, códigos ni teléfonos.
 */

/** Un número con su punto de miles y la coma decimal: 1250000 → "1.250.000", 6.5 → "6,5" */
export function fijo(v: number | null | undefined, decimales = 0): string | undefined {
  if (v == null || !Number.isFinite(v)) return undefined
  return v.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
}

/**
 * Lo que se escribió en un campo de cantidad, al número crudo ("12.500,5" → "12500.5").
 * La coma es el decimal. Sin coma, un solo punto seguido de 1 o 2 cifras también es
 * decimal ("6.5"); con 3 cifras o varios puntos son miles ("12.500", "1.250.000").
 */
export function aNumeroCrudo(texto: string): string {
  let t = texto.replace(/[^\d.,-]/g, "")
  const negativo = t.startsWith("-")
  t = t.replace(/-/g, "")
  let entero: string
  let decimal: string | null = null
  if (t.includes(",")) {
    const i = t.indexOf(",")
    entero = t.slice(0, i).replace(/\./g, "")
    decimal = t.slice(i + 1).replace(/[.,]/g, "")
  } else if (t.endsWith(".") && t.length > 1) {
    // Un punto al final, mientras se escribe, es el decimal que viene ("1.250." → "1250.")
    entero = t.slice(0, -1).replace(/\./g, "")
    decimal = ""
  } else {
    const puntos = t.split(".")
    if (puntos.length === 2 && puntos[1].length <= 2) {
      entero = puntos[0]
      decimal = puntos[1]
    } else {
      entero = t.replace(/\./g, "")
    }
  }
  // Ceros a la izquierda fuera ("007" → "7"), pero "0" y "0,5" quedan
  entero = entero.replace(/^0+(?=\d)/, "")
  if (decimal !== null && entero === "") entero = "0"
  const crudo = decimal !== null ? `${entero}.${decimal}` : entero
  return crudo && negativo ? `-${crudo}` : crudo
}

/**
 * CB-72: igual que aNumeroCrudo, pero sabiendo lo que se veía antes de editar.
 * Los puntos que la app puso como miles nunca pasan a ser decimales al borrar o
 * editar: "5.000" sin el último cero es 500, no 5,00. Un punto que se escribe al
 * final sí abre el decimal ("5.000." → 5000,), y un número pegado sin nada antes
 * se lee como siempre ("6.5" → 6,5).
 */
export function aNumeroCrudoEditando(texto: string, antes: string): string {
  if (antes.includes(".") && !texto.includes(",")) {
    const abreDecimal = texto.endsWith(".") && texto.length === antes.length + 1 && !antes.endsWith(".")
    const sinPuntos = texto.replace(/\./g, "")
    return aNumeroCrudo(abreDecimal ? `${sinPuntos}.` : sinPuntos)
  }
  // Al borrar el último decimal, la coma sola también se va ("1.250,5" → "1.250")
  if (texto.length < antes.length && texto.endsWith(",") && !antes.endsWith(",")) {
    return aNumeroCrudo(texto.slice(0, -1).replace(/\./g, ""))
  }
  return aNumeroCrudo(texto)
}

/** El número crudo de un campo, como se ve mientras se escribe: "12500.5" → "12.500,5" (respeta "6," y "6,50") */
export function conMiles(crudo: string): string {
  if (!crudo) return ""
  const negativo = crudo.startsWith("-")
  const sin = negativo ? crudo.slice(1) : crudo
  const [entero, decimal] = sin.split(".")
  const conPuntos = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return (negativo ? "-" : "") + conPuntos + (decimal !== undefined ? `,${decimal}` : "")
}
