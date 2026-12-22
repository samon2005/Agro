'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { usePermisos } from '@/components/agro/RolProvider'
import { NOMBRE_ROL, type RolFinca, type Seccion } from '@/lib/roles'
import { dbGenerico } from '@/lib/especiesConfig'
import { toast } from 'sonner'
import CodigosFinca from '@/components/agro/operarios/CodigosFinca'
import DesempenoEquipo from '@/components/agro/operarios/DesempenoEquipo'
import { getOperarios, actualizarEstadoOperario, nuevaContrasenaTemporal, quitarDeFinca, tareasPendientesDe } from '@/lib/supabase/actions'
import InvitarOperarioModal from '@/components/agro/operarios/InvitarOperarioModal'
import { useCategorias, OpcionesRol, NuevaCategoriaModal, ListaCategorias, valorCategoria, idDeValor, NUEVA_CATEGORIA } from '@/components/agro/operarios/CategoriasFinca'
import SeccionesPersonaModal from '@/components/agro/operarios/SeccionesPersonaModal'
import EditarOperarioModal from '@/components/agro/operarios/EditarOperarioModal'
import MiPerfilOperario, { type PersonaPerfil } from '@/components/agro/operarios/MiPerfilOperario'
import TareasEquipo from '@/components/agro/operarios/TareasEquipo'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { DIAS_SEMANA, leerHora, textoHorario } from '@/lib/desempeno'
import { aFechaLocal, hoyLocal } from '@/lib/fechas'
import HoraTurno from '@/components/agro/operarios/HoraTurno'
import DiasTurno from '@/components/agro/operarios/DiasTurno'
import { Ic } from '@/components/ui/icon'
import FranjaSeccion, { BOTON_FRANJA, BOTON_FRANJA_2 } from '@/components/ui/widgets/FranjaSeccion'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

type Operario = { id: string; full_name: string | null; cargo: string | null; activo: boolean; email: string | null; pago_monto: number | null; pago_periodo: string | null; rol: RolFinca; categoria_id?: string | null; tipo_contrato?: string | null; fecha_inicio_contrato?: string | null; fecha_fin_contrato?: string | null; contrasena_temporal?: string | null; secciones?: Seccion[] | null; entro_en?: string | null }

/** Recién registrada y sin secciones elegidas: el administrador debe revisarla */
const esNueva = (o: Operario) => !o.secciones && !!o.entro_en && Date.now() - new Date(o.entro_en).getTime() < 14 * 86_400_000

const PERIODO_LABEL: Record<string, string> = {
  mensual: 'mensual', quincenal: 'quincenal', semanal: 'semanal', diario: 'diario', por_hora: 'hora', por_tarea: 'por tarea',
}

function cop(n: number) {
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
}
type Turno = { id: string; operario_id: string; fecha: string; hora_inicio: string; hora_fin: string | null; area: string | null; dias_semana: number[] | null; hasta: string | null }

type Tab = 'turnos' | 'tareas' | 'desempeno'

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
}

const ITEM_MENU = 'cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm'

export default function OperariosPage() {
  const { fincaActual, loading: fincaLoading } = useFinca()
  const { manejarEquipo, verNomina, configurarFinca } = usePermisos()
  const supabase = createClient()

  const [operarios, setOperarios] = useState<Operario[]>([])
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('turnos')
  const [modalOperario, setModalOperario] = useState(false)
  // CB-11: categorías propias en "Rol de la finca"
  const { categorias, recargar: recargarCategorias } = useCategorias(fincaActual?.id)
  const [nuevaCategoriaPara, setNuevaCategoriaPara] = useState<Operario | null | 'sin'>(null)
  const [operarioEditar, setOperarioEditar] = useState<Operario | null>(null)
  // CB-167: el perfil que se abre al tocar el nombre
  const [perfilDe, setPerfilDe] = useState<PersonaPerfil | null>(null)
  const [seccionesDe, setSeccionesDe] = useState<Operario | null>(null)
  // Las contraseñas temporales se ven solo al tocar "Ver"
  const [verClave, setVerClave] = useState<Record<string, boolean>>({})

  // CB-90: el turno arranca en el inicio del trabajo de la persona y se repite en los días marcados
  const TURNO_VACIO = { operario_id: '', dias: [] as number[], hora_inicio: '', hora_fin: '' }
  const [formTurno, setFormTurno] = useState(TURNO_VACIO)
  const [showFormTurno, setShowFormTurno] = useState(false)
  // CB-104: el turno que se está editando (null = uno nuevo)
  const [turnoEditar, setTurnoEditar] = useState<Turno | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchAll = useCallback(async () => {
    // Mis tareas (operario, zootecnista, recolector) no carga el equipo: el servidor
    // se lo niega y la página se caía con "Server Components render"
    if (!fincaActual || (!manejarEquipo && !verNomina)) { setLoading(false); return }
    setLoading(true)
    const [ops, t] = await Promise.all([
      getOperarios(fincaActual.id),
      supabase.from('turnos_operarios').select('*').eq('finca_id', fincaActual.id).order('fecha', { ascending: false }).limit(50),
    ])
    setOperarios(ops)
    setTurnos(t.data ?? [])
    setLoading(false)
  }, [fincaActual, supabase, manejarEquipo, verNomina])

  useEffect(() => { fetchAll() }, [fetchAll])
  // Eliminar personas del equipo es solo del Dueño de la finca (CB-08)
  const [miId, setMiId] = useState<string | null>(null)
  // El recordatorio de una tarea (la campana) abre la pestaña Tareas
  useEffect(() => { if (new URLSearchParams(window.location.search).has('tarea')) setTab('tareas') }, [])
  const [verCodigos, setVerCodigos] = useState(false)
  useEffect(() => { createClient().auth.getUser().then(({ data }) => setMiId(data.user?.id ?? null)) }, [])
  const esDueno = !!miId && fincaActual?.propietario_id === miId

  async function toggleActivo(op: Operario) {
    if (!fincaActual) return
    await actualizarEstadoOperario(fincaActual.id, op.id, !op.activo)
    setOperarios(prev => prev.map(o => o.id === op.id ? { ...o, activo: !o.activo } : o))
  }

  async function darNuevaClave(op: Operario) {
    if (!fincaActual) return
    if (!confirm(`¿Darle a ${op.full_name ?? 'esta persona'} una contraseña temporal nueva? La que tenga deja de servir y al entrar tendrá que poner la suya.`)) return
    const r = await nuevaContrasenaTemporal(fincaActual.id, op.id)
    if (r.error || !r.contrasena) { toast.error(r.error ?? 'No se pudo'); return }
    setOperarios(prev => prev.map(o => o.id === op.id ? { ...o, contrasena_temporal: r.contrasena } : o))
    setVerClave(prev => ({ ...prev, [op.id]: true }))
    toast.success('Contraseña temporal nueva lista')
  }

  async function quitar(op: Operario) {
    if (!fincaActual) return
    const pendientes = await tareasPendientesDe(fincaActual.id, op.id)
    const avisoTareas = pendientes > 0 ? `\n\nTiene ${pendientes} tarea${pendientes === 1 ? '' : 's'} sin hacer: quedará${pendientes === 1 ? '' : 'n'} sin responsable.` : ''
    if (!confirm(`¿Eliminar a ${op.full_name ?? 'esta persona'} del equipo? Ya no podrá entrar a la finca. Lo que registró se queda con su nombre.${avisoTareas}`)) return
    const r = await quitarDeFinca(fincaActual.id, op.id)
    if (r.error) { toast.error(r.error); return }
    setOperarios(prev => prev.filter(o => o.id !== op.id))
    toast.success(r.tareasSinResponsable ? `Eliminada del equipo. ${r.tareasSinResponsable} tarea${r.tareasSinResponsable === 1 ? '' : 's'} quedó sin responsable: asígnala en Tareas.` : 'Eliminada del equipo')
  }

  function cerrarFormTurno() {
    setShowFormTurno(false)
    setTurnoEditar(null)
    setFormTurno(TURNO_VACIO)
  }

  function abrirEditarTurno(t: Turno) {
    setTurnoEditar(t)
    setFormTurno({
      operario_id: t.operario_id,
      dias: t.dias_semana ?? [],
      hora_inicio: t.hora_inicio.slice(0, 5),
      hora_fin: t.hora_fin ? t.hora_fin.slice(0, 5) : '',
    })
    setShowFormTurno(true)
  }

  async function guardarTurno(e: React.FormEvent) {
    e.preventDefault()
    if (!fincaActual) return
    const op = operarios.find(o => o.id === formTurno.operario_id)
    if (!op) { toast.error('Elige a la persona'); return }
    if (!turnoEditar && !op.fecha_inicio_contrato) { toast.error('Primero completa la fecha de inicio del trabajo de la persona'); return }
    if (formTurno.dias.length === 0) { toast.error('Marca al menos un día de la semana'); return }
    if (!formTurno.hora_inicio.trim()) { toast.error('Pon la hora de entrada'); return }
    // CB-106: los campos de hora dan HH:MM; se revisa por si el navegador deja algo a medias
    const entrada = leerHora(formTurno.hora_inicio)
    const salida = formTurno.hora_fin.trim() ? leerHora(formTurno.hora_fin) : null
    if (!entrada || (formTurno.hora_fin.trim() && !salida)) { toast.error('Completa la hora, con minutos y am o pm'); return }
    const datos = { dias_semana: [...formTurno.dias].sort(), hora_inicio: entrada, hora_fin: salida }
    setSaving(true)
    let error: unknown = null
    if (turnoEditar) {
      // CB-104: si el turno ya venía corriendo, el cambio vale desde hoy: el de
      // antes se cierra ayer y queda en la Nómina de esos días; si todavía no
      // empezaba, se corrige tal cual.
      const hoy = hoyLocal()
      if (turnoEditar.fecha < hoy) {
        const ayer = new Date(hoy + 'T00:00:00'); ayer.setDate(ayer.getDate() - 1)
        const nuevo = await supabase.from('turnos_operarios').insert({
          finca_id: fincaActual.id, operario_id: turnoEditar.operario_id, fecha: hoy, area: turnoEditar.area, ...datos,
        }).select('id').single()
        error = nuevo.error
        if (!error) {
          const cierre = await supabase.from('turnos_operarios').update({ hasta: aFechaLocal(ayer) }).eq('id', turnoEditar.id)
          error = cierre.error
          if (error && nuevo.data) await supabase.from('turnos_operarios').delete().eq('id', nuevo.data.id)
        }
      } else {
        error = (await supabase.from('turnos_operarios').update(datos).eq('id', turnoEditar.id)).error
      }
    } else {
      error = (await supabase.from('turnos_operarios').insert({
        finca_id: fincaActual.id, operario_id: op.id, fecha: op.fecha_inicio_contrato!, ...datos,
      })).error
    }
    setSaving(false)
    if (error) { toast.error('No se pudo guardar el turno'); return }
    toast.success(turnoEditar ? 'Turno actualizado' : 'Turno guardado')
    cerrarFormTurno()
    fetchAll()
  }

  async function borrarTurno(t: Turno) {
    if (!confirm(`¿Borrar el turno de ${nombreOperario(t.operario_id)}?`)) return
    const { error } = await supabase.from('turnos_operarios').delete().eq('id', t.id)
    if (error) { toast.error('No se pudo borrar el turno'); return }
    setTurnos(prev => prev.filter(x => x.id !== t.id))
  }

  /** Los días con su letra (CB-99), sin la fecha de inicio; los turnos de antes, su fecha */
  function cuandoTurno(t: Turno) {
    if (!t.dias_semana?.length) return <span className="text-gray-500">Solo el {fmt(t.fecha)}</span>
    return <DiasTurno dias={t.dias_semana} />
  }

  // Los turnos que ya terminaron (porque se editaron, CB-104) no salen en la lista
  const turnosVigentes = turnos.filter(t => !t.hasta || t.hasta >= hoyLocal())

  function nombreOperario(id: string | null) {
    if (!id) return 'Sin asignar'
    return operarios.find(o => o.id === id)?.full_name ?? 'Operario'
  }

  if (fincaLoading) return <div className="p-4 md:p-8"><Skeleton className="h-8 w-64 mb-6" /><Skeleton className="h-64 rounded-xl" /></div>

  async function cambiarRol(op: Operario, rol: string) {
    if (!fincaActual) return
    if (rol === NUEVA_CATEGORIA) { setNuevaCategoriaPara(op); return }
    // Al cambiar el rol, las secciones marcadas a mano se quitan: vuelve a ver lo del rol nuevo
    if (op.secciones) {
      await dbGenerico(supabase).rpc('asignar_secciones_miembro', { p_finca: fincaActual.id, p_perfil: op.id, p_secciones: null })
      setOperarios(prev => prev.map(o => o.id === op.id ? { ...o, secciones: null } : o))
    }
    const categoriaId = idDeValor(rol)
    if (categoriaId) {
      const { error } = await dbGenerico(supabase).rpc('asignar_categoria_miembro', { p_finca: fincaActual.id, p_perfil: op.id, p_categoria: categoriaId })
      if (error) { toast.error(error.message); return }
      setOperarios(prev => prev.map(o => o.id === op.id ? { ...o, rol: 'operario', categoria_id: categoriaId } : o))
      toast.success(`${op.full_name ?? 'La persona'} ahora es ${categorias.find(c => c.id === categoriaId)?.nombre ?? 'de la categoría'}`)
      return
    }
    const { error } = await dbGenerico(supabase).rpc('cambiar_rol_miembro', { p_finca: fincaActual.id, p_perfil: op.id, p_rol: rol })
    if (error) { toast.error(error.message); return }
    setOperarios(prev => prev.map(o => o.id === op.id ? { ...o, rol: rol as RolFinca, categoria_id: null } : o))
    toast.success(`${op.full_name ?? 'La persona'} ahora es ${NOMBRE_ROL[rol as RolFinca]}`)
  }

  // Contabilidad y nómina: solo el desempeño y el pago del equipo
  if (!manejarEquipo && verNomina) {
    if (!fincaActual) return null
    return (
      <div className="space-y-6 p-4 md:p-8">
        <FranjaSeccion corta titulo="Nómina" />
        {loading ? <Skeleton className="h-64 rounded-xl" /> : (
          <>
            <DesempenoEquipo fincaId={fincaActual.id} fincaNombre={fincaActual.nombre} operarios={operarios} />
            <div className="superficie rounded-2xl p-4">
              <p className="mb-3 text-sm font-medium text-gray-800">Contrato y pago de cada persona</p>
              <ul className="divide-y divide-gray-100">
                {operarios.map(op => (
                  <li key={op.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span><span className="font-medium text-gray-900">{op.full_name ?? '—'}</span> <span className="text-gray-500">· {NOMBRE_ROL[op.rol]}</span></span>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => setOperarioEditar(op)}>Contrato y pago</Button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
        <EditarOperarioModal open={!!operarioEditar} onClose={() => setOperarioEditar(null)} fincaId={fincaActual.id} operario={operarioEditar} onUpdated={fetchAll} />
      </div>
    )
  }

  if (!manejarEquipo) {
    if (!fincaActual) return null
    return <MiPerfilOperario fincaId={fincaActual.id} />
  }

  // El perfil de los demás lo abren solo el Dueño y el Administrador
  if (perfilDe && fincaActual && configurarFinca) {
    return <MiPerfilOperario key={perfilDe.id} fincaId={fincaActual.id} persona={perfilDe} onVolver={() => setPerfilDe(null)} />
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      <FranjaSeccion corta titulo="Equipo" acciones={<>
        {/* CB-20: el código de la finca va en un botón pequeño, no en un cuadro grande */}
        <button type="button" className={BOTON_FRANJA_2} aria-expanded={verCodigos} onClick={() => setVerCodigos(v => !v)}>
          <Ic n="enlace" className="size-4" /> Código de la finca
        </button>
        <button type="button" className={BOTON_FRANJA} onClick={() => setModalOperario(true)}><Ic n="mas" className="size-4" /> Agregar persona</button>
      </>} />

      {fincaActual && verCodigos && <CodigosFinca fincaId={fincaActual.id} />}

      {/* CB-167: una tarjeta por persona; el nombre con su inicial abre su perfil */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-tinta">Personas</h2>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 rounded-3xl" />)}</div>
        ) : operarios.length === 0 ? (
          <div className="superficie rounded-3xl py-10 text-center text-gray-500">
            <p className="mb-2 text-3xl"><Ic n="operario" /></p>
            <p>Sin personas en el equipo</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {operarios.map(op => {
              const nombre = op.full_name ?? 'Sin nombre'
              const cara = (
                <>
                  <span aria-hidden className={cn('flex size-11 shrink-0 items-center justify-center rounded-full font-heading text-lg font-bold', op.activo ? 'bg-monte text-white' : 'bg-gray-200 text-gray-600')}>{nombre.trim().charAt(0).toUpperCase()}</span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 leading-tight font-semibold break-words text-tinta">{nombre}</span>
                    {configurarFinca && <span className="text-xs font-medium text-monte group-hover:underline">Ver perfil</span>}
                  </span>
                </>
              )
              return (
                <li key={op.id} className="superficie flex min-h-64 flex-col gap-3 rounded-3xl p-4">
                  <div className="flex items-start gap-1">
                    {configurarFinca ? (
                      <button type="button" className="group flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left"
                        onClick={() => setPerfilDe({ ...op, categoria: categorias.find(c => c.id === op.categoria_id)?.nombre ?? null, tipo_contrato: op.tipo_contrato ?? null, fecha_inicio_contrato: op.fecha_inicio_contrato ?? null, fecha_fin_contrato: op.fecha_fin_contrato ?? null })}>
                        {cara}
                      </button>
                    ) : <div className="flex min-w-0 flex-1 items-center gap-3">{cara}</div>}
                  <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`Opciones de ${op.full_name ?? 'la persona'}`} className="inline-flex size-9 items-center justify-center rounded-full text-lg font-bold leading-none text-gray-500 hover:bg-gray-100 hover:text-tinta">⋯</DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60 rounded-2xl p-1.5">
                      <DropdownMenuItem className={ITEM_MENU} onClick={() => setOperarioEditar(op)}><Ic n="editar" className="size-4 text-monte" /> Editar</DropdownMenuItem>
                      {op.contrasena_temporal && (
                        <DropdownMenuItem className={ITEM_MENU} onClick={() => setVerClave(prev => ({ ...prev, [op.id]: !prev[op.id] }))}>
                          <Ic n="abierto" className="size-4 text-monte" /> {verClave[op.id] ? 'Ocultar contraseña temporal' : 'Ver contraseña temporal'}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem className={ITEM_MENU} onClick={() => darNuevaClave(op)}><Ic n="ciclo" className="size-4 text-monte" /> Dar contraseña nueva</DropdownMenuItem>
                      <DropdownMenuItem className={ITEM_MENU} onClick={() => toggleActivo(op)}><Ic n={op.activo ? 'prohibido' : 'listo'} className="size-4 text-monte" /> {op.activo ? 'Desactivar' : 'Activar'}</DropdownMenuItem>
                      {esDueno && <DropdownMenuItem className={`${ITEM_MENU} text-red-600`} onClick={() => quitar(op)}><Ic n="borrar" className="size-4" /> Eliminar del equipo</DropdownMenuItem>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  </div>
                  <div>
                    <select value={op.categoria_id ? valorCategoria(op.categoria_id) : op.rol === 'trabajador' ? 'operario' : op.rol} onChange={e => cambiarRol(op, e.target.value)}
                      aria-label={`Rol de ${nombre}`}
                      className="h-10 w-full rounded-xl border border-gray-200 bg-white px-2 text-sm">
                      <OpcionesRol categorias={categorias} conNueva />
                    </select>
                    {op.rol !== 'administrador' && (
                      <button type="button" className={cn('mt-1.5 text-xs font-medium hover:underline', esNueva(op) ? 'rounded-full bg-amber-100 px-2 py-0.5 text-amber-800' : 'text-green-800')} onClick={() => setSeccionesDe(op)}>
                        {esNueva(op) ? 'Nueva: elige sus secciones' : op.secciones ? `Secciones (${op.secciones.length})` : 'Elegir secciones'}
                      </button>
                    )}
                  </div>
                  <dl className="mt-auto space-y-1.5 border-t border-gray-100 pt-3 text-sm">
                    <div><dt className="text-xs text-gray-500">Correo</dt><dd className="break-all text-gray-800">{op.email ?? '—'}</dd></div>
                    {op.contrasena_temporal && verClave[op.id] && <div><dt className="text-xs text-gray-500">Contraseña temporal</dt><dd className="font-mono text-gray-900">{op.contrasena_temporal}</dd></div>}
                    <div className="flex items-end justify-between gap-2">
                      <div><dt className="text-xs text-gray-500">Pago</dt><dd className="text-gray-800">{op.pago_monto ? `${cop(op.pago_monto)} / ${PERIODO_LABEL[op.pago_periodo ?? ''] ?? op.pago_periodo}` : '—'}</dd></div>
                      <Badge className={op.activo ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}>{op.activo ? 'Activo' : 'Inactivo'}</Badge>
                    </div>
                  </dl>
                </li>
              )
            })}
          </ul>
        )}
        {categorias.length > 0 && (
          <div className="superficie overflow-hidden rounded-3xl">
            <ListaCategorias categorias={categorias} onBorrada={recargarCategorias}
              personasPorCategoria={operarios.reduce<Record<string, number>>((m, o) => { if (o.categoria_id) m[o.categoria_id] = (m[o.categoria_id] ?? 0) + 1; return m }, {})} />
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-x-2 border-b border-gray-200">
        {([{ id: 'turnos' as const, label: 'Turnos' }, { id: 'tareas' as const, label: 'Tareas' }, { id: 'desempeno' as const, label: 'Nómina' }]).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn('px-3 sm:px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors', tab === t.id ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700')}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'desempeno' ? (
        fincaActual && <DesempenoEquipo fincaId={fincaActual.id} fincaNombre={fincaActual.nombre} operarios={operarios} />
      ) : tab === 'turnos' ? (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button variant="outline" className="text-sm" onClick={() => { if (showFormTurno && !turnoEditar) cerrarFormTurno(); else { setTurnoEditar(null); setFormTurno(TURNO_VACIO); setShowFormTurno(true) } }}>+ Registrar turno</Button>
          </div>
          {showFormTurno && (
            <Card className="border-green-200"><CardContent className="p-4">
              <form onSubmit={guardarTurno} className="space-y-3">
                {turnoEditar && <p className="text-sm font-semibold text-gray-900">Editar turno</p>}
                {(() => {
                  const op = operarios.find(o => o.id === formTurno.operario_id)
                  const fin = op?.tipo_contrato === 'fijo' ? op.fecha_fin_contrato : null
                  return (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Persona *</Label>
                        {/* CB-88: la lista y el campo muestran el nombre, nunca el código */}
                        <Select disabled={!!turnoEditar} value={formTurno.operario_id} onValueChange={v => setFormTurno(p => ({ ...p, operario_id: v ?? '' }))}
                          items={Object.fromEntries(operarios.map(o => [o.id, o.full_name ?? 'Sin nombre']))}>
                          <SelectTrigger className="w-full"><SelectValue placeholder="Elegir…" /></SelectTrigger>
                          <SelectContent alignItemWithTrigger={false}>
                            {operarios.filter(o => o.activo).map(o => (
                              <SelectItem key={o.id} value={o.id}>
                                {o.full_name ?? 'Sin nombre'}
                                {operarios.some(x => x.id !== o.id && x.full_name === o.full_name) && <span className="ml-1 text-xs text-gray-400">· {o.categoria_id ? (categorias.find(c => c.id === o.categoria_id)?.nombre ?? NOMBRE_ROL[o.rol]) : NOMBRE_ROL[o.rol]}{o.email ? ` · ${o.email}` : ''}</span>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Desde</Label>
                        {turnoEditar ? (
                          <p className="py-2 text-sm text-gray-800">
                            {turnoEditar.fecha < hoyLocal()
                              ? <>Hoy, {fmt(hoyLocal())} <span className="text-xs text-gray-500">(el cambio vale desde hoy; los días pasados quedan como estaban)</span></>
                              : fmt(turnoEditar.fecha)}
                          </p>
                        ) : !op ? (
                          <p className="py-2 text-sm text-gray-400">El inicio del trabajo de la persona</p>
                        ) : op.fecha_inicio_contrato ? (
                          <p className="py-2 text-sm text-gray-800">
                            {fmt(op.fecha_inicio_contrato)} <span className="text-xs text-gray-500">(inicio del trabajo{fin ? `; hasta el ${fmt(fin)}, fin del contrato` : ''})</span>
                          </p>
                        ) : (
                          <p className="py-1 text-sm text-amber-800">
                            Falta su fecha de inicio del trabajo.{' '}
                            <button type="button" className="font-medium underline" onClick={() => setOperarioEditar(op)}>Completarla</button>
                          </p>
                        )}
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs">Días del turno *</Label>
                        <div className="flex flex-wrap gap-1.5">
                          {DIAS_SEMANA.map(d => {
                            const activo = formTurno.dias.includes(d.n)
                            return (
                              <button key={d.n} type="button" aria-pressed={activo} title={d.largo} aria-label={d.largo}
                                onClick={() => setFormTurno(p => ({ ...p, dias: activo ? p.dias.filter(x => x !== d.n) : [...p.dias, d.n] }))}
                                className={cn('size-10 rounded-lg border text-sm font-semibold transition-colors',
                                  activo ? 'border-green-700 bg-green-700 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-green-300')}>
                                {d.letra}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                        <div className="space-y-1"><Label className="text-xs">Entrada *</Label><HoraTurno value={formTurno.hora_inicio} onChange={v => setFormTurno(p => ({ ...p, hora_inicio: v }))} /></div>
                        <div className="space-y-1"><Label className="text-xs">Salida</Label><HoraTurno value={formTurno.hora_fin} onChange={v => setFormTurno(p => ({ ...p, hora_fin: v }))} /></div>
                      </div>
                    </div>
                  )
                })()}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={cerrarFormTurno}>Cancelar</Button>
                  <Button type="submit" disabled={saving} className="bg-green-700 hover:bg-green-800 text-white">{saving ? 'Guardando...' : turnoEditar ? 'Guardar cambios' : 'Guardar'}</Button>
                </div>
              </form>
            </CardContent></Card>
          )}
          <Card><CardContent className="p-0">
            {turnosVigentes.length === 0 ? (
              <div className="py-10 text-center text-gray-400"><p className="text-3xl mb-2"><Ic n="reloj" /></p><p>Sin turnos registrados</p></div>
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Persona</TableHead><TableHead>Días</TableHead><TableHead>Horario</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {turnosVigentes.map(t => (
                    <TableRow key={t.id}>
                      <TableCell className="text-sm font-medium">{nombreOperario(t.operario_id)}</TableCell>
                      <TableCell className="text-sm">{cuandoTurno(t)}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-gray-600">{textoHorario(t.hora_inicio, t.hora_fin)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {/* CB-104: se editan los turnos por días de una persona activa */}
                        {!!t.dias_semana?.length && operarios.find(o => o.id === t.operario_id)?.activo && (
                          <button onClick={() => abrirEditarTurno(t)} className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700" title="Editar turno" aria-label="Editar turno"><Ic n="editar" className="size-4" /></button>
                        )}
                        <button onClick={() => borrarTurno(t)} className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600" title="Borrar turno"><Ic n="borrar" className="size-4" /></button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent></Card>
        </div>
      ) : fincaActual ? (
        <TareasEquipo fincaId={fincaActual.id} operarios={operarios} puedeEditar />
      ) : null}

      {fincaActual && (
        <>
          <InvitarOperarioModal open={modalOperario} onClose={() => setModalOperario(false)} fincaId={fincaActual.id} onCreated={fetchAll}
            categorias={categorias} onNuevaCategoria={() => setNuevaCategoriaPara('sin')} />
          <NuevaCategoriaModal open={nuevaCategoriaPara !== null} fincaId={fincaActual.id} categorias={categorias}
            onClose={() => setNuevaCategoriaPara(null)}
            onCreada={c => {
              const op = nuevaCategoriaPara
              setNuevaCategoriaPara(null)
              recargarCategorias()
              if (op && op !== 'sin') cambiarRol(op, valorCategoria(c.id))
            }} />
          {seccionesDe && (
            <SeccionesPersonaModal fincaId={fincaActual.id} persona={seccionesDe} onClose={() => setSeccionesDe(null)}
              onGuardadas={s => setOperarios(prev => prev.map(o => o.id === seccionesDe.id ? { ...o, secciones: s } : o))} />
          )}
          <EditarOperarioModal
            open={!!operarioEditar}
            onClose={() => setOperarioEditar(null)}
            fincaId={fincaActual.id}
            operario={operarioEditar}
            onUpdated={fetchAll}
          />
        </>
      )}
    </div>
  )
}
