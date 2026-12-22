'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Json } from '@/types/database'
import { useEsAdmin, RolFincaContext, SeccionesCategoriaContext, NombreCategoriaContext, VistaDuenoContext } from './RolProvider'
import { dbGenerico } from '@/lib/especiesConfig'
import { SECCIONES_SOLO_RESULTADOS, type RolFinca, type Seccion } from '@/lib/roles'

type Finca = {
  id: string
  nombre: string
  municipio: string | null
  departamento: string | null
  hectareas: number | null
  area_valor: number | null
  area_unidad: string | null
  tipo_produccion: string[] | null
  etapas_cerdos: string[] | null
  /** Parámetros de cerdos que la granja cambió (ver src/lib/configCerdos.ts) */
  config_cerdos?: Json | null
  /** Parámetros de aves que la granja cambió (ver src/lib/configAves.ts) */
  config_aves?: Json | null
  lineas_geneticas?: string[] | null
  /** CB-155: las guías que la finca dejó activas (una por línea, desde el Banco de Guías) */
  guias_activas?: string[] | null
  /** Rangos de peso con que la granja clasifica los lechones al destete */
  tallas_destete?: { nombre: string; desde: number }[] | null
  altitud_msnm: number | null
  velocidad_viento_kmh: number | null
  clima_predominante: string | null
  temperatura_promedio_ext: number | null
  latitud: number | null
  longitud: number | null
  precio_huevo_b?: number | null
  precio_huevo_a?: number | null
  precio_huevo_aa?: number | null
  precio_huevo_aaa?: number | null
  precio_huevo_jumbo?: number | null
  precio_huevo_c?: number | null
  /** Días de limpieza y desinfección del galpón entre un lote y el siguiente */
  dias_vacio_sanitario?: number
  propietario_id?: string | null
  /** Cuándo quedó completo el registro por pasos (CB-62); null = todavía sale en Resumen */
  registro_completo_en?: string | null
  /** Finca con datos viejos: tiene producción pero no ventas registradas */
  sin_registro_ventas?: boolean
}

type FincaContextType = {
  fincas: Finca[]
  fincaActual: Finca | null
  setFincaActual: (f: Finca) => void
  /** El administrador vuelve a su Resumen de fincas, sin finca elegida */
  salirDeFinca: () => void
  loading: boolean
  refetch: () => void
}

const FincaContext = createContext<FincaContextType | null>(null)

/** La última finca elegida en este navegador, para quien maneja varias */
const CLAVE_FINCA = 'agro:finca-actual'

export function useFinca() {
  const ctx = useContext(FincaContext)
  if (!ctx) throw new Error('useFinca must be used inside FincaProvider')
  return ctx
}

export default function FincaProvider({ children }: { children: React.ReactNode }) {
  const [fincas, setFincas] = useState<Finca[]>([])
  const [fincaActual, setFincaActual] = useState<Finca | null>(null)
  const [loading, setLoading] = useState(true)
  // El administrador no tiene finca propia: empieza en su Resumen de fincas
  // y solo queda dentro de una finca cuando entra a ella.
  const esAdmin = useEsAdmin()

  // Al volver a leer no se muestra "cargando": eso cerraba la ventana abierta y
  // borraba lo que faltaba por guardar (Datos de la finca)
  async function fetchFincas() {
    const supabase = createClient()
    const { data } = await supabase
      .from('fincas')
      .select('*')
      .order('created_at', { ascending: true })

    const list = data ?? []
    setFincas(list)
    setFincaActual(prev => {
      if (!prev) {
        const guardada = typeof window !== 'undefined' ? window.localStorage.getItem(CLAVE_FINCA) : null
        return list.find(f => f.id === guardada) ?? (esAdmin ? null : list[0] ?? null)
      }
      // Si la finca abierta ya no está (la eliminaron), se pasa a otra (CB-66)
      return list.find(f => f.id === prev.id) ?? (esAdmin ? null : list[0] ?? null)
    })
    setLoading(false)
  }

  useEffect(() => { fetchFincas() }, [])

  // El rol de quien entra en la finca que está viendo (lo decide la base: rol_en_finca)
  // y, si tiene una categoría propia de la finca (CB-11), las pantallas que ve
  const [rolFinca, setRolFinca] = useState<{ finca: string; rol: RolFinca | null; secciones: Seccion[] | null; categoria: string | null } | null>(null)
  const idActual = fincaActual?.id ?? null
  useEffect(() => {
    if (!idActual) return
    let vigente = true
    const db = dbGenerico(createClient())
    // CB-79: la primera vez que la persona abre esta finca (cuenta para el paso 4 del registro)
    db.rpc('marcar_ingreso_finca', { p_finca: idActual }).then(() => {})
    Promise.all([
      db.rpc('rol_en_finca', { finca: idActual }),
      db.rpc('mi_categoria_en_finca', { finca: idActual }),
      // Las secciones que el administrador le marcó a esta persona (si las marcó, mandan)
      createClient().auth.getUser().then(({ data: u }) => db.from('finca_miembros').select('secciones').eq('finca_id', idActual).eq('perfil_id', u.user?.id ?? '').maybeSingle()),
    ]).then(([{ data }, { data: cat }, { data: mio }]) => {
      const c = (cat as { nombre: string; secciones: Seccion[] }[] | null)?.[0] ?? null
      if (vigente) setRolFinca({ finca: idActual, rol: (data as RolFinca | null) ?? null, secciones: (mio as { secciones: Seccion[] | null } | null)?.secciones ?? c?.secciones ?? null, categoria: c?.nombre ?? null })
    })
    return () => { vigente = false }
  }, [idActual])
  // undefined mientras llega el rol de la finca elegida; null sin finca
  const rolVigente = !idActual ? null : rolFinca && rolFinca.finca === idActual ? rolFinca.rol : undefined

  // CB-75: el Dueño elige si solo ve resultados (se guarda en su membresía de esta finca)
  const [miId, setMiId] = useState<string | null>(null)
  useEffect(() => { createClient().auth.getUser().then(({ data }) => setMiId(data.user?.id ?? null)) }, [])
  const esDueno = !!miId && fincaActual?.propietario_id === miId
  const [solo, setSolo] = useState<{ finca: string; v: boolean } | null>(null)
  useEffect(() => {
    if (!idActual || !esDueno || !miId) return
    let vigente = true
    dbGenerico(createClient()).from('finca_miembros').select('solo_resultados').eq('finca_id', idActual).eq('perfil_id', miId).maybeSingle()
      .then(({ data }) => { if (vigente) setSolo({ finca: idActual, v: (data as { solo_resultados?: boolean } | null)?.solo_resultados === true }) })
    return () => { vigente = false }
  }, [idActual, esDueno, miId])
  const soloResultados = esDueno && solo?.finca === idActual && solo.v
  async function cambiarVista(v: boolean) {
    if (!idActual) return
    const { error } = await dbGenerico(createClient()).rpc('cambiar_vista_dueno', { p_finca: idActual, p_solo: v })
    if (error) throw error
    setSolo({ finca: idActual, v })
  }
  const seccionesVigentes = soloResultados ? SECCIONES_SOLO_RESULTADOS : rolFinca && rolFinca.finca === idActual ? rolFinca.secciones : null

  function elegirFinca(f: Finca) {
    setFincaActual(f)
    window.localStorage.setItem(CLAVE_FINCA, f.id)
  }

  function salirDeFinca() {
    setFincaActual(null)
    window.localStorage.removeItem(CLAVE_FINCA)
  }

  return (
    <FincaContext.Provider value={{ fincas, fincaActual, setFincaActual: elegirFinca, salirDeFinca, loading, refetch: fetchFincas }}>
      <RolFincaContext.Provider value={rolVigente}>
        <VistaDuenoContext.Provider value={{ esDueno, soloResultados, cambiar: cambiarVista }}>
        <SeccionesCategoriaContext.Provider value={seccionesVigentes}>
          <NombreCategoriaContext.Provider value={rolFinca && rolFinca.finca === idActual ? rolFinca.categoria : null}>
            {children}
          </NombreCategoriaContext.Provider>
        </SeccionesCategoriaContext.Provider>
        </VistaDuenoContext.Provider>
      </RolFincaContext.Provider>
    </FincaContext.Provider>
  )
}
