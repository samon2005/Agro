'use client'

import { createContext, useContext } from 'react'
import { permisos, type RolFinca, type Seccion } from '@/lib/roles'

type Rol = 'admin' | 'propietario' | 'trabajador'

const RolContext = createContext<{ rol: Rol; esAdmin: boolean } | null>(null)

/**
 * El rol de quien entra en la finca que está viendo (lo pone FincaProvider; lib/roles).
 * undefined mientras llega de la base; null sin finca.
 */
export const RolFincaContext = createContext<RolFinca | null | undefined>(null)

/** Las pantallas de la categoría propia de quien entra (CB-11); null si no tiene */
export const SeccionesCategoriaContext = createContext<Seccion[] | null>(null)

export function useSeccionesCategoria(): Seccion[] | null {
  return useContext(SeccionesCategoriaContext)
}

/** El nombre de la categoría propia de quien entra (Aseador…); null si no tiene */
export const NombreCategoriaContext = createContext<string | null>(null)
export function useNombreCategoria(): string | null {
  return useContext(NombreCategoriaContext)
}

/**
 * CB-75: la vista que eligió el Dueño en la finca que está viendo. soloResultados =
 * solo ve resultados, sin botones de registrar ni el registro por pasos.
 */
export const VistaDuenoContext = createContext<{ esDueno: boolean; soloResultados: boolean; cambiar: (solo: boolean) => Promise<void> }>(
  { esDueno: false, soloResultados: false, cambiar: async () => {} })
export function useVistaDueno() {
  return useContext(VistaDuenoContext)
}

/** Lo que puede hacer quien entra en la finca que está viendo (rol y categoría) */
export function usePermisos() {
  const p = permisos(useRolFinca(), useSeccionesCategoria())
  const { soloResultados } = useVistaDueno()
  /** El Dueño solo está viendo resultados: no salen los botones de registrar */
  return { ...p, soloVer: soloResultados }
}

/**
 * El rol de siempre, para lo que solo distingue si se ve la plata: "propietario"
 * para el administrador de la finca y "trabajador" para el resto. Sale del rol en
 * la finca que se está viendo; sin finca, del perfil.
 */
export function useRol(): Rol {
  const ctx = useContext(RolContext)
  const rolFinca = useContext(RolFincaContext)
  const marcadas = useContext(SeccionesCategoriaContext)
  if (!ctx) throw new Error('useRol must be used inside RolProvider')
  if (ctx.esAdmin) return 'propietario'
  if (rolFinca) return permisos(rolFinca, marcadas).verDinero ? 'propietario' : 'trabajador'
  return ctx.rol
}

/**
 * El rol detallado en la finca que se está viendo (zootecnista, recolector…).
 * Mientras llega de la base, el del perfil.
 */
export function useRolFinca(): RolFinca {
  const ctx = useContext(RolContext)
  const rolFinca = useContext(RolFincaContext)
  if (ctx?.esAdmin) return 'propietario'
  return rolFinca ?? (ctx?.rol === 'trabajador' ? 'trabajador' : 'propietario')
}

/**
 * Si quien entra ve la plata (costos, precios, valores): solo Dueño, Administrador,
 * Contador y Asesor (CB-27). Para el resto los campos de dinero no aparecen.
 */
export function useVerDinero(): boolean {
  return useRol() !== 'trabajador'
}

/** false mientras el rol de la finca todavía no llega de la base */
export function useRolListo(): boolean {
  const ctx = useContext(RolContext)
  const rolFinca = useContext(RolFincaContext)
  return !!ctx?.esAdmin || rolFinca !== undefined
}

/** El administrador de fincas ve y edita todas las fincas (tabla administradores). */
export function useEsAdmin() {
  const ctx = useContext(RolContext)
  if (!ctx) throw new Error('useEsAdmin must be used inside RolProvider')
  return ctx.esAdmin
}

export default function RolProvider({ rol, esAdmin = false, children }: { rol: Rol; esAdmin?: boolean; children: React.ReactNode }) {
  return <RolContext.Provider value={{ rol, esAdmin }}>{children}</RolContext.Provider>
}
