/** La finca ya dice dónde queda: departamento y municipio (paso 1 de CB-62 y CB-68; igual en la base: registro_finca_completo) */
export function fincaConUbicacion(f: { municipio?: string | null; departamento?: string | null } | null | undefined): boolean {
  return !!(f?.municipio?.trim() && f?.departamento?.trim())
}

const EVENTO_REGISTRO = 'registro-finca-cambio'
/**
 * CB-84: avisa que cambió algo que cuenta para los pasos del registro (galpón,
 * alimento, lote). La barra y la guía se ponen al día sin recargar la página.
 */
export function avisarCambioRegistro() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_REGISTRO))
}
export function alCambiarRegistro(fn: () => void): () => void {
  window.addEventListener(EVENTO_REGISTRO, fn)
  return () => window.removeEventListener(EVENTO_REGISTRO, fn)
}
