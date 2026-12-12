'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { useFinca } from '@/components/agro/FincaProvider'
import { usePermisos, useRolListo } from '@/components/agro/RolProvider'
import { alCambiarRegistro, fincaConUbicacion } from '@/lib/registroFinca'

export type EstadoPaso = 'hecho' | 'siguiente' | 'bloqueado' | 'disponible'
export type PasoRegistro = { t: string; d: string; href?: string; estado: EstadoPaso }

type Registro = { pasos: PasoRegistro[]; hechos: number; siguiente: number | null } | null

const RegistroContext = createContext<Registro>(null)

/** Los 4 pasos del registro de la finca mientras falte alguno; null si no le sale a quien entra */
export function useRegistroGuiado() {
  return useContext(RegistroContext)
}

/**
 * El registro de una finca de ponedoras, en orden (CB-62): información de la
 * finca, alimento, lotes y equipo de trabajo. Cada paso espera al anterior, menos
 * el último, que no espera ni bloquea: son las personas (CB-67) y queda hecho
 * cuando alguien, además del Dueño, entra por primera vez a esta finca (CB-79).
 * Con los cuatro hechos se marca en la finca (registro_completo_en) y no vuelve
 * a salir. Lo ven el Dueño y el Administrador, salvo el Dueño que eligió solo ver
 * resultados (CB-75). Sale completo en Resumen y como barra delgada en las demás
 * pantallas (CB-71). Se vuelve a revisar al cambiar de pantalla. La base revisa
 * los mismos pasos: registro_finca_completo (migración 111).
 */
export default function RegistroGuiadoProvider({ children }: { children: React.ReactNode }) {
  const { fincaActual: finca, refetch } = useFinca()
  const { configurarFinca, soloVer } = usePermisos()
  const rolListo = useRolListo()
  const ruta = usePathname()
  // CB-84: al crear un galpón, un alimento o un lote se vuelve a revisar, sin recargar
  const [vuelta, setVuelta] = useState(0)
  useEffect(() => alCambiarRegistro(() => setVuelta(v => v + 1)), [])
  const [hay, setHay] = useState<{ finca: string; galpones: boolean; alimento: boolean; lotes: boolean; equipo: boolean; invitados: boolean } | null>(null)

  const aplica = !!finca && rolListo && configurarFinca && !soloVer && !finca.registro_completo_en && (finca.tipo_produccion ?? []).includes('aves_ponedoras')
  const conUbicacion = fincaConUbicacion(finca)

  useEffect(() => {
    if (!aplica || !finca) return
    let vigente = true
    const supabase = createClient()
    const contar = { count: 'exact' as const, head: true }
    Promise.all([
      supabase.from('instalaciones').select('id', contar).eq('finca_id', finca.id).eq('especie', 'aves_ponedoras'),
      supabase.from('tipos_alimento_aves').select('id', contar).eq('finca_id', finca.id).eq('activo', true),
      supabase.from('lotes_aves').select('id', contar).eq('finca_id', finca.id),
      supabase.from('finca_miembros').select('perfil_id', contar).eq('finca_id', finca.id).neq('rol', 'propietario'),
      dbGenerico(supabase).rpc('finca_con_equipo_de_trabajo', { p_finca: finca.id }),
    ]).then(async ([g, a, l, m, e]) => {
      if (!vigente || g.error || a.error || l.error || m.error || e.error) return
      const r = { finca: finca.id, galpones: !!g.count, alimento: !!a.count, lotes: !!l.count, equipo: e.data === true, invitados: !!m.count }
      setHay(r)
      if (conUbicacion && r.galpones && r.alimento && r.lotes && r.equipo) {
        const { data } = await dbGenerico(supabase).rpc('marcar_registro_completo', { p_finca: finca.id })
        if (vigente && data === true) refetch()
      }
    })
    return () => { vigente = false }
    // refetch cambia la finca: al guardar sus datos se vuelve a revisar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aplica, finca, ruta, vuelta])

  let valor: Registro = null
  if (aplica && finca && hay?.finca === finca.id) {
    const hechos = [conUbicacion && hay.galpones, hay.alimento, hay.lotes, hay.equipo]
    if (!hechos.every(Boolean)) {
      const estado = (i: number): EstadoPaso => hechos[i] ? 'hecho' : i === 3 ? 'disponible' : hechos.slice(0, i).every(Boolean) ? 'siguiente' : 'bloqueado'
      const textos: Omit<PasoRegistro, 'estado'>[] = [
        { t: 'Información de la finca', d: hechos[0] ? 'Ubicación y galpones' : !hay.galpones ? 'Registra al menos un galpón' : 'Elige el departamento y el municipio' },
        { t: 'Alimento', d: hechos[1] ? 'Ya hay alimento' : hechos[0] ? 'Registra al menos un alimento' : 'Primero la información de la finca', href: '/alimento' },
        { t: 'Lotes', d: hechos[2] ? 'Ya hay aves registradas' : hechos[0] && hechos[1] ? 'Registra las aves de un galpón' : 'Primero el alimento', href: '/aves-ponedoras' },
        { t: 'Equipo de trabajo', d: hechos[3] ? 'Ya hay personas en la finca' : hay.invitados ? 'Falta que entre a la finca la persona que agregaste' : 'Agrega a las personas de la finca, cuando quieras', href: '/operarios' },
      ]
      const pasos = textos.map((p, i) => ({ ...p, estado: estado(i) }))
      const i = pasos.findIndex(p => p.estado === 'siguiente')
      valor = { pasos, hechos: hechos.filter(Boolean).length, siguiente: i >= 0 ? i : pasos.findIndex(p => p.estado !== 'hecho') }
    }
  }

  return <RegistroContext.Provider value={valor}>{children}</RegistroContext.Provider>
}
