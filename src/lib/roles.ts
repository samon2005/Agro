/**
 * Los roles de cada finca y lo que puede hacer cada uno (migraciones 085 y 087).
 * Es la única fuente de la matriz de permisos: el menú, el bloqueo de páginas, el
 * Resumen y los botones leen de aquí. En la base, el rol vive en
 * finca_miembros.rol y solo lo cambia el administrador de la finca.
 *
 * Cada rol solo ve las secciones de su trabajo. La matriz completa, explicada
 * para José, está en la propuesta de roles (para-jose/) y en el plan de Obsidian.
 */
export type RolFinca =
  | 'propietario' | 'administrador' | 'asesor' | 'zootecnista' | 'operario' | 'recolector' | 'contador' | 'trabajador'
/** Los roles que se pueden dar con un código o al invitar */
export type RolAsignable = 'administrador' | 'asesor' | 'zootecnista' | 'operario' | 'recolector' | 'contador'

/** Las secciones de la app */
export type Seccion =
  | 'resumen'      // Resumen de la finca
  | 'galpones'     // Galpones, naves y pollo: el día a día de los animales
  | 'huevos'       // Huevos de la finca (bodega)
  | 'alimento'     // Alimento
  | 'inventario'   // Inventario de insumos y equipos
  | 'sanidad'      // Calendario
  | 'historial'    // Historial de cría de cerdos
  | 'reportes'     // Reportes y análisis
  | 'ventas'       // Ventas de la finca
  | 'finanzas'     // Finanzas: costos, ingresos, utilidad
  | 'equipo'       // Operarios: invitar, códigos, roles, turnos y tareas de todos
  | 'nomina'       // Desempeño y pago del equipo
  | 'misTareas'    // Las tareas y turnos propios

export const ROLES_ASIGNABLES: { v: RolAsignable; t: string; d: string }[] = [
  { v: 'operario', t: 'Operario', d: 'El día a día: registra producción, alimento y sanidad, y hace sus tareas' },
  { v: 'recolector', t: 'Recolector', d: 'Recoge y registra los huevos, y hace sus tareas' },
  { v: 'zootecnista', t: 'Zootecnista', d: 'La parte técnica: galpones, metas, sanidad y reportes de producción, sin la plata' },
  { v: 'asesor', t: 'Asesor o profesor', d: 'Ve todo, con la plata y las alertas, para orientar; no maneja el equipo' },
  { v: 'contador', t: 'Contabilidad y nómina', d: 'Solo la plata: ventas, finanzas, reportes de dinero y el pago del equipo' },
  { v: 'administrador', t: 'Administrador de finca', d: 'Acceso total: todo lo de la finca, la plata y el equipo' },
]

export const NOMBRE_ROL: Record<RolFinca, string> = {
  propietario: 'Dueño',
  administrador: 'Administrador de finca',
  asesor: 'Asesor o profesor',
  zootecnista: 'Zootecnista',
  operario: 'Operario',
  recolector: 'Recolector',
  contador: 'Contabilidad y nómina',
  trabajador: 'Operario',
}

const TODAS: Seccion[] = ['resumen', 'galpones', 'huevos', 'alimento', 'inventario', 'sanidad', 'historial', 'reportes', 'ventas', 'finanzas', 'equipo', 'nomina', 'misTareas']

/** Las secciones que ve cada rol */
export const SECCIONES_ROL: Record<RolFinca, Seccion[]> = {
  propietario: TODAS,
  administrador: TODAS,
  // Los profesores de José: "parte administrativa y todo el detalle", sin manejar el equipo
  asesor: ['resumen', 'galpones', 'huevos', 'alimento', 'inventario', 'sanidad', 'historial', 'reportes', 'ventas', 'finanzas', 'nomina'],
  zootecnista: ['resumen', 'galpones', 'huevos', 'alimento', 'inventario', 'sanidad', 'historial', 'reportes', 'misTareas'],
  operario: ['resumen', 'galpones', 'huevos', 'alimento', 'inventario', 'sanidad', 'historial', 'misTareas'],
  // José (CB-12): el recolector solo ve Mis tareas y la pestaña Producción del galpón
  recolector: ['galpones', 'sanidad', 'misTareas'],
  contador: ['resumen', 'reportes', 'ventas', 'finanzas', 'nomina', 'sanidad'],
  trabajador: ['resumen', 'galpones', 'huevos', 'alimento', 'inventario', 'sanidad', 'historial', 'misTareas'],
}

/**
 * CB-75: el Dueño que elige "Solo ver resultados" ve solo estas pantallas. Es su
 * vista, no le quita permisos: Equipo sigue porque eliminar personas es suyo.
 */
export const SECCIONES_SOLO_RESULTADOS: Seccion[] = ['resumen', 'reportes', 'finanzas', 'ventas', 'equipo']

export const esAdministrador = (r: RolFinca | null) => r === 'propietario' || r === 'administrador'

/**
 * Las pantallas que se pueden marcar en una categoría propia de la finca (CB-11).
 * Ninguna con plata: la categoría es un Operario con otras pantallas.
 */
export const SECCIONES_CATEGORIA: { v: Seccion; t: string }[] = [
  { v: 'misTareas', t: 'Mis tareas' },
  { v: 'galpones', t: 'Galpones, naves y pollo' },
  { v: 'huevos', t: 'Huevos' },
  { v: 'alimento', t: 'Alimento' },
  { v: 'inventario', t: 'Inventario' },
  { v: 'sanidad', t: 'Calendario' },
  { v: 'historial', t: 'Historial de cría' },
  { v: 'reportes', t: 'Reportes de producción' },
  { v: 'resumen', t: 'Resumen' },
]

/**
 * Lo que puede hacer cada rol. Con categoría (CB-11), las pantallas son las que
 * marcó el administrador; lo demás sigue al rol (Operario).
 */
export function permisos(r: RolFinca | null, seccionesCategoria?: Seccion[] | null) {
  const rol: RolFinca = r ?? 'trabajador'
  const secciones = seccionesCategoria ?? SECCIONES_ROL[rol]
  const ve = (s: Seccion) => secciones.includes(s)
  const admin = esAdministrador(rol)
  return {
    ve,
    /** Plata: costos, ventas, utilidad, precios (también dentro de otras secciones) */
    // Con secciones marcadas por persona, la plata sigue a finanzas / ventas / nómina (igual que puede_ver_dinero en la base)
    verDinero: admin || (seccionesCategoria ? secciones.some(s => s === 'finanzas' || s === 'ventas' || s === 'nomina') : rol === 'contador' || rol === 'asesor'),
    /** Ve la producción de los animales (huevos, postura, mortalidad, alimento) */
    verProduccion: ve('galpones'),
    verReportes: ve('reportes'),
    /** Invitar, códigos y roles */
    manejarEquipo: ve('equipo'),
    /** Ver y anotar el pago del equipo */
    verNomina: ve('nomina'),
    /** Datos de la finca, galpones, precios */
    configurarFinca: admin,
    /** Registrar aves, importar, cerrar lotes, cambiar la salida, ajustar metas */
    manejarLotes: admin || rol === 'zootecnista' || rol === 'asesor',
    /** Corregir las horas de las labores de los demás (CB-30); igual a puede_corregir_labores en la base */
    corregirLabores: admin || rol === 'zootecnista',
    /** En el galpón, solo la pestaña de producción (el recolector) */
    soloProduccion: rol === 'recolector',
  }
}

/**
 * La primera página de cada rol: el Resumen, o si no lo ve (el recolector), sus
 * galpones; si tampoco, sus tareas.
 */
export function paginaInicio(r: RolFinca | null, hrefGalpones: string | null, seccionesCategoria?: Seccion[] | null): string {
  const p = permisos(r, seccionesCategoria)
  if (p.ve('resumen')) return '/dashboard'
  if (p.ve('galpones') && hrefGalpones) return hrefGalpones
  return '/operarios'
}

/** La sección de cada página (para bloquear la que no le toca al rol) */
export function seccionDeRuta(ruta: string): Seccion | null {
  const r = (p: string) => ruta === p || ruta.startsWith(p + '/')
  if (r('/dashboard')) return 'resumen'
  if (r('/aves-ponedoras') || r('/cerdos') || r('/pollo-engorde') || r('/animales') || r('/produccion') || r('/bioseguridad')) return 'galpones'
  if (r('/huevos')) return 'huevos'
  if (r('/alimento')) return 'alimento'
  if (r('/inventario')) return 'inventario'
  if (r('/calendario')) return 'sanidad'
  if (r('/historial')) return 'historial'
  if (r('/reportes')) return 'reportes'
  if (r('/ventas')) return 'ventas'
  if (r('/finanzas')) return 'finanzas'
  // Operarios: cada rol ve ahí lo suyo (el equipo, la nómina o sus tareas)
  return null
}
