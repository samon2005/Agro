import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'

export const db = () => dbGenerico(createClient())

export interface FincaPanel {
  id: string; nombre: string; municipio: string | null; departamento: string | null; tipo_produccion: string[] | null
  created_at: string; propietario_nombre: string | null; propietario_correo: string | null
  miembros: number; aves: number; ultimo_registro: string | null
}
export interface Seguimiento { finca_id: string; estado: string; notas: string | null }
export interface Prospecto {
  id: string; nombre: string; finca: string | null; telefono: string | null; correo: string | null; municipio: string | null
  especie: string | null; animales: number | null; etapa: string; siguiente: string | null; fecha_siguiente: string | null
  responsable: string | null; notas: string | null
}
export interface Texto { clave: 'vision' | 'mision' | 'valores'; texto: string; borrador: boolean }
export interface Meta {
  id: string; area: string; titulo: string; objetivo: number; avance: number; unidad: string | null
  fecha_limite: string | null; responsable: string | null
}
export interface Datos { fincas: FincaPanel[]; seguimiento: Seguimiento[]; prospectos: Prospecto[]; textos: Texto[]; metas: Meta[] }

export const ETAPAS = [
  { id: 'nuevo', texto: 'Nuevo' }, { id: 'contactado', texto: 'Contactado' }, { id: 'demo', texto: 'Demostración' },
  { id: 'propuesta', texto: 'Propuesta' }, { id: 'ganado', texto: 'Ganado' }, { id: 'perdido', texto: 'Perdido' },
]
export const ESTADOS_FINCA = [
  { id: 'sin_clasificar', texto: 'Sin clasificar' }, { id: 'cliente', texto: 'Cliente' }, { id: 'piloto', texto: 'Piloto' },
  { id: 'prueba', texto: 'De prueba' }, { id: 'inactiva', texto: 'Inactiva' },
]

export const mil = (n: number) => Number(n).toLocaleString('es-CO')
export const fecha = (f: string) => new Date(f.length === 10 ? f + 'T00:00:00' : f).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
export const campo = 'h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-tinta outline-none focus:border-monte'
