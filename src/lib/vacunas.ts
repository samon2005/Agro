'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { semanaDeVida } from '@/lib/referencias'

/**
 * El esquema de vacunación de la finca (CB-74). La finca tiene una lista ordenada
 * de vacunas; las marcadas en_esquema son las que deben tener sus aves, con la
 * semana de vida si se quiere. La app compara el esquema con lo aplicado a cada
 * lote: las vacunas registradas y las "Vacunas que traen" al llegar.
 */
export type VacunaFinca = { id?: string; nombre: string; orden: number; en_esquema: boolean; semana_vida: number | null }

/** La lista con que arranca cada finca (José, 9 dic 2026) */
export const VACUNAS_INICIALES = ['Marek', 'Newcastle + Bronquitis', 'Gumboro', 'Viruela aviar', 'Encefalomielitis aviar']

export const normalizarVacuna = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

const iniciales = (): VacunaFinca[] => VACUNAS_INICIALES.map((nombre, i) => ({ nombre, orden: i, en_esquema: false, semana_vida: null }))

/** La lista de vacunas de la finca; si todavía no tiene, la de arranque (sin guardar) */
export function useVacunasFinca(fincaId: string | null | undefined) {
  const [lista, setLista] = useState<{ finca: string; vacunas: VacunaFinca[]; guardada: boolean } | null>(null)
  const cargar = useCallback(async () => {
    if (!fincaId) return
    const { data } = await dbGenerico(createClient()).from('vacunas_finca').select('id, nombre, orden, en_esquema, semana_vida')
      .eq('finca_id', fincaId).order('orden').order('nombre')
    const filas = (data ?? []) as VacunaFinca[]
    setLista({ finca: fincaId, vacunas: filas.length ? filas : iniciales(), guardada: filas.length > 0 })
  }, [fincaId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar() }, [cargar])
  const vigente = lista && lista.finca === fincaId ? lista : null
  return { vacunas: vigente?.vacunas ?? iniciales(), guardada: vigente?.guardada ?? false, cargando: !vigente, recargar: cargar }
}

export type EstadoVacuna = 'aplicada' | 'toca' | 'atrasada' | 'pendiente'

/**
 * Compara el esquema con lo aplicado al lote. Las vacunas que no coinciden con
 * ningún nombre de la lista quedan como "sin clasificar".
 */
export function compararEsquema(
  vacunas: VacunaFinca[],
  aplicadas: { vacuna: string; fecha_aplicacion: string }[],
  lote: { fecha_inicio: string; fecha_nacimiento: string | null; vacunas_llegada: string | null },
  hoy: string,
) {
  const esquema = vacunas.filter(v => v.en_esquema)
  const nombres = new Set(vacunas.map(v => normalizarVacuna(v.nombre)))
  // Las que traen al llegar cuentan como aplicadas el día de la llegada
  const traen = (lote.vacunas_llegada ?? '').split(',').map(x => x.trim()).filter(Boolean)
    .map(v => ({ vacuna: v, fecha_aplicacion: lote.fecha_inicio, llegada: true }))
  const todas = [...aplicadas.map(a => ({ ...a, llegada: false })), ...traen]
  const semanaHoy = semanaDeVida(lote.fecha_nacimiento, hoy)
  const filas = esquema.map(v => {
    const hechas = todas.filter(a => normalizarVacuna(a.vacuna) === normalizarVacuna(v.nombre))
      .sort((a, b) => a.fecha_aplicacion.localeCompare(b.fecha_aplicacion))
    const primera = hechas[0] ?? null
    const estado: EstadoVacuna = primera ? 'aplicada'
      : v.semana_vida != null && semanaHoy != null ? (semanaHoy > v.semana_vida ? 'atrasada' : semanaHoy === v.semana_vida ? 'toca' : 'pendiente')
      : 'pendiente'
    return { ...v, estado, fecha: primera?.fecha_aplicacion ?? null, alLlegar: primera?.llegada ?? false }
  })
  const sinClasificar = [...new Set(todas.filter(a => !nombres.has(normalizarVacuna(a.vacuna))).map(a => a.vacuna))]
  return { filas, total: esquema.length, aplicadas: filas.filter(f => f.estado === 'aplicada').length, sinClasificar }
}
