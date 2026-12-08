/** La finca ya dice dónde queda: municipio, departamento o coordenadas (paso 1 de CB-62; igual en la base: registro_finca_completo) */
export function fincaConUbicacion(f: { municipio?: string | null; departamento?: string | null; latitud?: number | null; longitud?: number | null } | null | undefined): boolean {
  return !!(f?.municipio?.trim() || f?.departamento?.trim() || (f?.latitud != null && f?.longitud != null))
}
