'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Ic } from '@/components/ui/icon'
import TareasEquipo from './TareasEquipo'
import LaboresRegistradas, { useLabores } from '@/components/agro/labores/LaboresRegistradas'
import { hoyLocal } from '@/lib/fechas'
import { sumarDias } from '@/lib/cierreSemanal'
import { useRolFinca, useNombreCategoria, usePermisos } from '@/components/agro/RolProvider'
import { NOMBRE_ROL } from '@/lib/roles'
import { textoDias } from '@/lib/desempeno'

type Perfil = { full_name: string | null; cargo: string | null; pago_monto: number | null; pago_periodo: string | null; tipo_contrato: string | null; fecha_inicio_contrato: string | null; fecha_fin_contrato: string | null }
type Turno = { id: string; fecha: string; hora_inicio: string; hora_fin: string | null; area: string | null; dias_semana: number[] | null }

const PERIODO_LABEL: Record<string, string> = {
  mensual: 'mensual', quincenal: 'quincenal', semanal: 'semanal', diario: 'diario', por_tarea: 'por tarea',
}

function cop(n: number) {
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
}

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface Props { fincaId: string }

/** El Zootecnista no ve Nómina: corrige aquí las labores de los últimos 15 días (CB-30) */
function LaboresDelEquipo({ fincaId }: { fincaId: string }) {
  const hoy = hoyLocal()
  return <LaboresRegistradas labores={useLabores(fincaId, sumarDias(hoy, -14), hoy)} />
}

export default function MiPerfilOperario({ fincaId }: Props) {
  const rol = useRolFinca()
  const nombreCategoria = useNombreCategoria()
  const { corregirLabores } = usePermisos()
  const supabase = createClient()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    setUserId(user.id)
    const [perfilRes, turnosRes] = await Promise.all([
      supabase.from('profiles').select('full_name, cargo, pago_monto, pago_periodo, tipo_contrato, fecha_inicio_contrato, fecha_fin_contrato').eq('id', user.id).single(),
      supabase.from('turnos_operarios').select('id, fecha, hora_inicio, hora_fin, area, dias_semana').eq('finca_id', fincaId).eq('operario_id', user.id).order('fecha', { ascending: false }).limit(30),
    ])
    setPerfil(perfilRes.data ?? null)
    setTurnos(turnosRes.data ?? [])
    setLoading(false)
  }, [fincaId, supabase])

  useEffect(() => { fetchAll() }, [fetchAll])

  if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-48 rounded-xl" /></div>

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><span><Ic n="operario" /></span> Mi Perfil</h2>
        <p className="text-gray-500 mt-1">Tu rol, calendario de turnos y tareas asignadas</p>
      </div>

      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div><p className="text-xs text-green-700">Nombre</p><p className="font-semibold text-green-900">{perfil?.full_name ?? '—'}</p></div>
          <div><p className="text-xs text-green-700">Rol en la finca</p><p className="font-semibold text-green-900">{nombreCategoria ?? NOMBRE_ROL[rol]}</p></div>
          <div>
            <p className="text-xs text-green-700">Pago</p>
            <p className="font-semibold text-green-900">
              {perfil?.pago_monto ? `${cop(perfil.pago_monto)} (${PERIODO_LABEL[perfil.pago_periodo ?? ''] ?? perfil?.pago_periodo})` : 'No definido'}
            </p>
          </div>
          {/* CB-89: desde cuándo trabaja en la finca */}
          <div><p className="text-xs text-green-700">Inicio del trabajo</p><p className="font-semibold text-green-900">{perfil?.fecha_inicio_contrato ? fmt(perfil.fecha_inicio_contrato) : 'No anotado'}</p></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-gray-700"><Ic n="reloj" /> Mi calendario de turnos</CardTitle></CardHeader>
        <CardContent className="p-0">
          {turnos.length === 0 ? (
            <div className="py-10 text-center text-gray-400"><p className="text-3xl mb-2"><Ic n="reloj" /></p><p>Sin turnos asignados</p></div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Días</TableHead><TableHead>Entrada y salida</TableHead><TableHead>Área</TableHead></TableRow></TableHeader>
              <TableBody>
                {turnos.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">
                      {/* CB-90: el turno se repite cada semana en sus días */}
                      {t.dias_semana?.length
                        ? `${textoDias(t.dias_semana)} · desde el ${fmt(t.fecha)}${perfil?.tipo_contrato === 'fijo' && perfil.fecha_fin_contrato ? ` hasta el ${fmt(perfil.fecha_fin_contrato)}` : ''}`
                        : `Solo el ${fmt(t.fecha)}`}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">Entrada {t.hora_inicio.slice(0, 5)}{t.hora_fin ? ` · Salida ${t.hora_fin.slice(0, 5)}` : ''}</TableCell>
                    <TableCell className="text-sm text-gray-500">{t.area ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-gray-700"><Ic n="diario" /> Mis tareas</p>
        {userId && (
          <TareasEquipo
            fincaId={fincaId}
            operarios={[{ id: userId, full_name: perfil?.full_name ?? null }]}
            soloDe={userId}
            puedeEditar={false}
          />
        )}
      </div>

      {corregirLabores && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-700"><Ic n="reloj" /> Labores del equipo, últimos 15 días</p>
          <LaboresDelEquipo fincaId={fincaId} />
        </div>
      )}
    </div>
  )
}
