import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

type Servicio = Database['public']['Tables']['servicios_cerdos']['Row']

/**
 * Los grupos sincronizados que ya se usan en la finca (CB-02, José 1 dic 2026):
 * los de los servicios y los de las cerdas, el más reciente primero.
 */
export async function gruposDeFinca(supabase: SupabaseClient<Database>, fincaId: string): Promise<string[]> {
  const [s, r] = await Promise.all([
    supabase.from('servicios_cerdos').select('grupo_sincronizado').eq('finca_id', fincaId)
      .not('grupo_sincronizado', 'is', null).order('created_at', { ascending: false }).limit(200),
    supabase.from('reproductoras_cerdos').select('grupo_sincronizado').eq('finca_id', fincaId)
      .not('grupo_sincronizado', 'is', null).limit(200),
  ])
  const todos = [...(s.data ?? []), ...(r.data ?? [])]
    .map(x => (x.grupo_sincronizado ?? '').trim())
    .filter(Boolean)
  return [...new Set(todos)]
}

/** Lo que tiene un servicio para saber si está completo */
export interface DatosServicio {
  origen_semen: string | null
  verraco: string | null
  codigo_semen: string | null
  macho_id: string | null
  inseminador: string | null
  grupo_sincronizado: string | null
  /** La hora de cada aplicación ('' o null si no se anotó) */
  horas: (string | null)[]
}

/**
 * Lo que le falta a un servicio (CB-03, José 1 dic 2026). No impide guardarlo:
 * solo avisa. Calidad del celo y observaciones no cuentan.
 * Sin nada que falte, devuelve una lista vacía.
 */
export function faltaEnServicio(d: DatosServicio): string[] {
  const falta: string[] = []
  const vacio = (v: string | null | undefined) => !v || !v.trim()
  // Cada aplicación sin hora, con su número: "hora de la aplicación 1" (como lo pide José)
  if (d.horas.length === 0) falta.push('no hay aplicaciones registradas')
  d.horas.forEach((h, i) => { if (vacio(h)) falta.push(`hora de la aplicación ${i + 1}`) })
  if (d.origen_semen === 'comprado' || d.origen_semen == null) {
    if (vacio(d.codigo_semen) && vacio(d.verraco)) falta.push('semen (código o proveedor)')
  } else if (vacio(d.macho_id)) {
    falta.push('macho')
  }
  // En monta natural no hay quien insemine
  if (d.origen_semen !== 'monta' && vacio(d.inseminador)) falta.push('quién inseminó')
  if (vacio(d.grupo_sincronizado)) falta.push('grupo sincronizado')
  return falta
}

/** Lo que le falta a un servicio ya guardado, con sus aplicaciones */
export function faltaEnServicioGuardado(s: Servicio, horas: (string | null)[]): string[] {
  return faltaEnServicio({
    origen_semen: s.origen_semen, verraco: s.verraco, codigo_semen: s.codigo_semen, macho_id: s.macho_id,
    inseminador: s.inseminador, grupo_sincronizado: s.grupo_sincronizado, horas,
  })
}
