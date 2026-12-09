/** La finca ya dice dónde queda: departamento y municipio (paso 1 de CB-62 y CB-68; igual en la base: registro_finca_completo) */
export function fincaConUbicacion(f: { municipio?: string | null; departamento?: string | null } | null | undefined): boolean {
  return !!(f?.municipio?.trim() && f?.departamento?.trim())
}
