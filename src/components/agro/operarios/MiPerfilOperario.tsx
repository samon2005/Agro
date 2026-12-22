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
import { NOMBRE_ROL, type RolFinca } from '@/lib/roles'
import { textoHorario } from '@/lib/desempeno'
import DiasTurno from './DiasTurno'
import MiDesempeno from './MiDesempeno'
import FranjaSeccion, { BOTON_FRANJA_2 } from '@/components/ui/widgets/FranjaSeccion'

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

/** CB-167: el perfil de otra persona del equipo, que abren el Dueño y el Administrador (solo para ver) */
export type PersonaPerfil = Perfil & { id: string; rol: RolFinca; categoria: string | null; activo: boolean }

interface Props { fincaId: string; persona?: PersonaPerfil; onVolver?: () => void }

/** El Zootecnista no ve Nómina: corrige aquí las labores de los últimos 15 días (CB-30) */
function LaboresDelEquipo({ fincaId }: { fincaId: string }) {
  const hoy = hoyLocal()
  return <LaboresRegistradas labores={useLabores(fincaId, sumarDias(hoy, -14), hoy)} />
}

export default function MiPerfilOperario({ fincaId, persona, onVolver }: Props) {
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
    const id = persona?.id ?? (await supabase.auth.getUser()).data.user?.id
    if (!id) { setLoading(false); return }

    setUserId(id)
    // Los datos de otra persona ya vienen de Equipo: cada quien solo lee su propia ficha
    const [suPerfil, turnosRes] = await Promise.all([
      persona ?? supabase.from('profiles').select('full_name, cargo, pago_monto, pago_periodo, tipo_contrato, fecha_inicio_contrato, fecha_fin_contrato').eq('id', id).single().then(r => r.data),
      supabase.from('turnos_operarios').select('id, fecha, hora_inicio, hora_fin, area, dias_semana, hasta').eq('finca_id', fincaId).eq('operario_id', id).order('fecha', { ascending: false }).limit(30),
    ])
    setPerfil(suPerfil ?? null)
    // Los turnos que ya terminaron (se editaron, CB-104) no salen
    setTurnos((turnosRes.data ?? []).filter(t => !t.hasta || t.hasta >= hoyLocal()))
    setLoading(false)
  }, [fincaId, supabase, persona])

  useEffect(() => { fetchAll() }, [fetchAll])

  const tienePago = !!perfil?.pago_monto

  if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-48 rounded-xl" /></div>

  return (
    <div className="space-y-6 p-4 md:p-8">
      {persona
        ? <FranjaSeccion corta titulo={persona.full_name ?? 'Sin nombre'} detalle={persona.activo ? undefined : 'Persona desactivada: no puede entrar a la finca'}
            acciones={<button type="button" className={BOTON_FRANJA_2} onClick={onVolver}><Ic n="flecha" className="size-4 rotate-180" /> Volver a Equipo</button>} />
        : <FranjaSeccion corta titulo="Mi perfil" />}

      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div><p className="text-xs text-green-700">Nombre</p><p className="font-semibold text-green-900">{perfil?.full_name ?? '—'}</p></div>
          <div><p className="text-xs text-green-700">Rol en la finca</p><p className="font-semibold text-green-900">{persona ? persona.categoria ?? NOMBRE_ROL[persona.rol] : nombreCategoria ?? NOMBRE_ROL[rol]}</p></div>
          {tienePago && <div>
            <p className="text-xs text-green-700">Pago</p>
            <p className="font-semibold text-green-900">
              {perfil?.pago_monto ? `${cop(perfil.pago_monto)} (${PERIODO_LABEL[perfil.pago_periodo ?? ''] ?? perfil?.pago_periodo})` : 'No definido'}
            </p>
          </div>}
          {/* CB-89: desde cuándo trabaja en la finca */}
          {perfil?.fecha_inicio_contrato && <div><p className="text-xs text-green-700">Inicio del trabajo</p><p className="font-semibold text-green-900">{fmt(perfil.fecha_inicio_contrato)}</p></div>}
        </CardContent>
      </Card>

      {/* El Dueño y quien no tiene turnos ni pago no ven nómina, estrellas ni turnos vacíos */}
      {userId && (tienePago || turnos.length > 0) && <MiDesempeno fincaId={fincaId} userId={userId} deOtro={!!persona} />}

      {turnos.length > 0 && (
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-gray-700"><Ic n="reloj" /> {persona ? 'Calendario de turnos' : 'Mi calendario de turnos'}</CardTitle></CardHeader>
        <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Días</TableHead><TableHead>Horario</TableHead></TableRow></TableHeader>
              <TableBody>
                {turnos.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">
                      {/* CB-99: los días con su letra; el inicio del trabajo va arriba, en su tarjeta */}
                      {t.dias_semana?.length ? <DiasTurno dias={t.dias_semana} /> : `Solo el ${fmt(t.fecha)}`}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-gray-600">{textoHorario(t.hora_inicio, t.hora_fin)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
        </CardContent>
      </Card>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-gray-700"><Ic n="diario" /> {persona ? 'Tareas' : 'Mis tareas'}</p>
        {userId && (
          <TareasEquipo
            fincaId={fincaId}
            operarios={[{ id: userId, full_name: perfil?.full_name ?? null }]}
            soloDe={userId}
            puedeEditar={false}
          />
        )}
      </div>

      {corregirLabores && !persona && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-700"><Ic n="reloj" /> Labores del equipo, últimos 15 días</p>
          <LaboresDelEquipo fincaId={fincaId} />
        </div>
      )}
    </div>
  )
}
