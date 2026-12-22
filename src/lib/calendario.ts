import { compararEsquema, normalizarVacuna, vacunasQueTraen } from '@/lib/vacunas'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { aFechaLocal } from '@/lib/fechas'
import { calcularFechaLiberacion } from '@/lib/sanitario'
import type { FaseAlimento } from '@/lib/programaAlimento'
import { fechaDeSemanaDeVida } from '@/lib/referencias'
import { cargarProgramadas } from '@/lib/programadas'
import { dbGenerico } from '@/lib/especiesConfig'
import { obtenerMiembrosFinca } from '@/lib/operarios'
import { todasLasFilas } from '@/lib/todasLasFilas'
import { faseEnEspanol } from '@/lib/programaAlimento'

export type CategoriaCalendario =
  | 'vacuna' | 'tratamiento' | 'retiro' | 'recordatorio' | 'desinfeccion' | 'evento'
  | 'pesaje' | 'postura' | 'alimento' | 'entrada' | 'salida' | 'vacio' | 'visita' | 'venta'
  | 'tarea' | 'turno' | 'equipo' | 'vencimiento' | 'nomina' | 'consumo'

export const CATEGORIAS_CALENDARIO: { v: CategoriaCalendario; t: string; color: string; punto: string }[] = [
  { v: 'vacuna', t: 'Vacunas', color: 'bg-purple-100 text-purple-800', punto: 'bg-purple-500' },
  { v: 'tratamiento', t: 'Tratamientos', color: 'bg-blue-100 text-blue-800', punto: 'bg-blue-500' },
  { v: 'recordatorio', t: 'Dosis por aplicar', color: 'bg-sky-100 text-sky-800', punto: 'bg-sky-500' },
  { v: 'retiro', t: 'Retiro (huevo no comercializable)', color: 'bg-red-100 text-red-800', punto: 'bg-red-500' },
  { v: 'evento', t: 'Eventos clínicos', color: 'bg-rose-100 text-rose-800', punto: 'bg-rose-500' },
  { v: 'desinfeccion', t: 'Desinfecciones', color: 'bg-teal-100 text-teal-800', punto: 'bg-teal-500' },
  { v: 'visita', t: 'Visitas del veterinario', color: 'bg-indigo-100 text-indigo-800', punto: 'bg-indigo-500' },
  { v: 'pesaje', t: 'Pesajes', color: 'bg-gray-200 text-gray-700', punto: 'bg-gray-500' },
  { v: 'consumo', t: 'Cambios de consumo', color: 'bg-yellow-200 text-yellow-900', punto: 'bg-yellow-600' },
  { v: 'alimento', t: 'Cambio de alimento', color: 'bg-orange-100 text-orange-800', punto: 'bg-orange-500' },
  { v: 'postura', t: 'Inicio de postura', color: 'bg-amber-100 text-amber-800', punto: 'bg-amber-500' },
  { v: 'entrada', t: 'Entrada de aves', color: 'bg-green-100 text-green-800', punto: 'bg-green-600' },
  { v: 'salida', t: 'Salida de aves', color: 'bg-stone-200 text-stone-700', punto: 'bg-stone-500' },
  { v: 'vacio', t: 'Vacío sanitario', color: 'bg-lime-100 text-lime-800', punto: 'bg-lime-500' },
  { v: 'venta', t: 'Ventas', color: 'bg-yellow-100 text-yellow-800', punto: 'bg-yellow-500' },
  { v: 'tarea', t: 'Tareas', color: 'bg-emerald-100 text-emerald-800', punto: 'bg-emerald-500' },
  { v: 'turno', t: 'Turnos', color: 'bg-cyan-100 text-cyan-800', punto: 'bg-cyan-500' },
  { v: 'equipo', t: 'Mantenimiento de equipos', color: 'bg-slate-200 text-slate-700', punto: 'bg-slate-500' },
  { v: 'vencimiento', t: 'Vencimientos del inventario', color: 'bg-fuchsia-100 text-fuchsia-800', punto: 'bg-fuchsia-500' },
  { v: 'nomina', t: 'Pagos de nómina', color: 'bg-violet-100 text-violet-800', punto: 'bg-violet-500' },
]
export const INFO_CATEGORIA = Object.fromEntries(CATEGORIAS_CALENDARIO.map(c => [c.v, c])) as Record<CategoriaCalendario, typeof CATEGORIAS_CALENDARIO[number]>

export interface EventoCalendario {
  id: string
  categoria: CategoriaCalendario
  fecha: string
  /** Último día, si dura varios (tratamiento, retiro, vacío sanitario) */
  hasta: string | null
  titulo: string
  detalle: string | null
  loteId: string
  galpon: string
  /** Lo que todavía no pasa: se programó o se espera */
  programado: boolean
}

const sumarDias = (fecha: string, dias: number) => {
  const d = new Date(fecha + 'T00:00:00')
  d.setDate(d.getDate() + dias)
  return aFechaLocal(d)
}

/**
 * Todas las fechas de la finca (CB-32), programadas y hechas: lo sanitario, el
 * ciclo de los galpones, pesajes, visitas del veterinario y ventas. No entran las
 * labores diarias (recolección, lavado de bebederos): esas viven en Tareas.
 */
/** Lo que ve cada perfil (CB-116): quién es y qué puede ver */
export interface PerfilCalendario {
  userId: string | null
  /** Maneja los galpones: ve lo sanitario, los pesajes, las visitas y el ciclo */
  manejarLotes: boolean
  /** Ve la plata: ventas, nómina */
  verDinero: boolean
  /** Ve inventario y equipos de la finca */
  verInventario: boolean
}

const MS = 24 * 60 * 60 * 1000

export async function cargarCalendario(
  supabase: SupabaseClient<Database>, fincaId: string, hoy: string,
  perfil: PerfilCalendario = { userId: null, manejarLotes: true, verDinero: true, verInventario: true },
): Promise<EventoCalendario[]> {
  const todos = perfil.manejarLotes
  const [lotesRes, vacRes, medRes, recRes, desRes, evRes, pesRes, programadas, vetsRes, ventasRes] = await Promise.all([
    supabase.from('lotes_aves').select('*').eq('finca_id', fincaId),
    // CB-137: la base entrega 1.000 filas por consulta; se pide de a páginas para que no se pierdan actividades
    todasLasFilas((d, h) => supabase.from('vacunaciones_aves').select('id, lote_id, fecha_aplicacion, vacuna, dosis, proxima_dosis').eq('finca_id', fincaId).order('id').range(d, h)),
    supabase.from('medicaciones_aves').select('id, lote_id, fecha_inicio, fecha_fin, medicamento, dosis, periodo_retiro_dias').eq('finca_id', fincaId),
    supabase.from('recordatorios_medicacion_aves').select('id, lote_id, medicacion_id, fecha, hora, completado').eq('finca_id', fincaId),
    todasLasFilas((d, h) => supabase.from('desinfecciones_aves').select('id, lote_id, fecha, producto').eq('finca_id', fincaId).order('id').range(d, h)),
    supabase.from('eventos_clinicos_aves').select('id, lote_id, fecha, tipo_evento, descripcion, aves_afectadas, origen, resuelto').eq('finca_id', fincaId),
    todasLasFilas((d, h) => supabase.from('pesos_lote_aves').select('id, lote_id, fecha, peso_promedio_g').eq('finca_id', fincaId).order('id').range(d, h)),
    cargarProgramadas(supabase, fincaId),
    supabase.from('veterinarios').select('id, nombre').eq('finca_id', fincaId),
    // Ventas sin valores: la base las da a todo el equipo, sin precios ni totales (105)
    dbGenerico(supabase).rpc('ventas_calendario', { p_finca: fincaId }),
  ])
  const lotes = lotesRes.data ?? []
  const lote = new Map(lotes.map(l => [l.id, l]))
  const galpon = (id: string) => lote.get(id)?.nombre ?? 'Galpón'
  const ev: EventoCalendario[] = []
  const meds = new Map((medRes.data ?? []).map(m => [m.id, m.medicamento]))

  const vacunasDe = new Map<string, NonNullable<typeof vacRes.data>>()
  for (const v of vacRes.data ?? []) vacunasDe.set(v.lote_id, [...(vacunasDe.get(v.lote_id) ?? []), v])
  for (const v of vacRes.data ?? []) {
    ev.push({ id: `vac-${v.id}`, categoria: 'vacuna', fecha: v.fecha_aplicacion, hasta: null, titulo: v.vacuna, detalle: v.dosis, loteId: v.lote_id, galpon: galpon(v.lote_id), programado: false })
    // CB-169: la dosis siguiente que ya se puso no queda pendiente (igual que en «Por vacunar»)
    const yaPuesta = vacunasDe.get(v.lote_id)!.some(o => o.fecha_aplicacion > v.fecha_aplicacion && normalizarVacuna(o.vacuna) === normalizarVacuna(v.vacuna))
    if (v.proxima_dosis && !yaPuesta) {
      ev.push({ id: `vacp-${v.id}`, categoria: 'vacuna', fecha: v.proxima_dosis, hasta: null, titulo: `${v.vacuna} (siguiente dosis)`, detalle: null, loteId: v.lote_id, galpon: galpon(v.lote_id), programado: v.proxima_dosis >= hoy })
    }
  }
  // CB-169: las «Vacunas que traen» cuentan como hechas el día de la llegada
  for (const l of lotes) {
    for (const v of vacunasQueTraen(l)) {
      ev.push({ id: `vacl-${l.id}-${normalizarVacuna(v)}`, categoria: 'vacuna', fecha: l.fecha_inicio, hasta: null, titulo: v, detalle: 'La traían al llegar', loteId: l.id, galpon: l.nombre, programado: false })
    }
  }
  for (const m of medRes.data ?? []) {
    ev.push({ id: `med-${m.id}`, categoria: 'tratamiento', fecha: m.fecha_inicio, hasta: m.fecha_fin, titulo: m.medicamento, detalle: m.dosis, loteId: m.lote_id, galpon: galpon(m.lote_id), programado: m.fecha_inicio > hoy })
    if (m.fecha_fin && m.periodo_retiro_dias) {
      // El huevo vuelve a ser comercializable el día de la liberación: el retiro va hasta el día antes
      const libera = aFechaLocal(calcularFechaLiberacion(m.fecha_fin, m.periodo_retiro_dias))
      ev.push({
        id: `ret-${m.id}`, categoria: 'retiro', fecha: sumarDias(m.fecha_fin, 1), hasta: sumarDias(libera, -1),
        titulo: `Retiro de ${m.medicamento}`, detalle: `Huevo comercializable desde el ${libera}`,
        loteId: m.lote_id, galpon: galpon(m.lote_id), programado: libera > hoy,
      })
    }
  }
  for (const r of recRes.data ?? []) {
    if (r.completado) continue
    ev.push({ id: `rec-${r.id}`, categoria: 'recordatorio', fecha: r.fecha, hasta: null, titulo: `Aplicar ${meds.get(r.medicacion_id) ?? 'tratamiento'}`, detalle: r.hora, loteId: r.lote_id, galpon: galpon(r.lote_id), programado: r.fecha >= hoy })
  }
  for (const d of desRes.data ?? []) {
    ev.push({ id: `des-${d.id}`, categoria: 'desinfeccion', fecha: d.fecha, hasta: null, titulo: d.producto, detalle: null, loteId: d.lote_id, galpon: galpon(d.lote_id), programado: false })
  }
  for (const e of evRes.data ?? []) {
    if (e.origen === 'mortalidad') continue
    ev.push({ id: `ev-${e.id}`, categoria: 'evento', fecha: e.fecha, hasta: null, titulo: e.tipo_evento, detalle: `${e.descripcion}${e.resuelto ? '' : ' · sin resolver'}`, loteId: e.lote_id, galpon: galpon(e.lote_id), programado: false })
  }
  for (const p of pesRes.data ?? []) {
    ev.push({ id: `pes-${p.id}`, categoria: 'pesaje', fecha: p.fecha, hasta: null, titulo: `Pesaje: ${Math.round(Number(p.peso_promedio_g))} g`, detalle: null, loteId: p.lote_id, galpon: galpon(p.lote_id), programado: false })
  }

  // ── Cambios de consumo (CB-137): cada vez que se fija lo que come el galpón ──
  const { data: consumos } = await todasLasFilas((d, h) => supabase.from('produccion_diaria_aves')
    .select('id, lote_id, fecha, alimento_kg, tipo_alimento_id, consumo_hasta').eq('finca_id', fincaId).not('consumo_hasta', 'is', null).order('id').range(d, h))
  if (consumos.length) {
    const { data: alim } = await supabase.from('tipos_alimento_aves').select('id, nombre').eq('finca_id', fincaId)
    const nombreAlim = new Map((alim ?? []).map(x => [x.id, x.nombre]))
    for (const c of consumos) {
      const kg = Number(c.alimento_kg).toLocaleString('es-CO', { maximumFractionDigits: 1 })
      ev.push({
        id: `con-${c.id}`, categoria: 'consumo', fecha: c.fecha, hasta: null,
        titulo: `Consumo: ${kg} kg/día${c.tipo_alimento_id && nombreAlim.get(c.tipo_alimento_id) ? ` de ${nombreAlim.get(c.tipo_alimento_id)}` : ''}`,
        detalle: c.consumo_hasta ? `Rige hasta el ${new Date(c.consumo_hasta + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}` : null,
        loteId: c.lote_id, galpon: galpon(c.lote_id), programado: c.fecha > hoy,
      })
    }
  }

  // ── Lo programado a mano: visitas del veterinario (CB-29) y pesajes (CB-33) ──
  const vets = new Map((vetsRes.data ?? []).map(v => [v.id, v.nombre]))
  for (const a of programadas) {
    const enLote = a.lote_id ? galpon(a.lote_id) : 'Toda la finca'
    if (a.tipo === 'visita_veterinario') {
      ev.push({ id: `vis-${a.id}`, categoria: 'visita', fecha: a.fecha, hasta: null, titulo: `Visita de ${vets.get(a.veterinario_id ?? '') ?? 'veterinario'}`, detalle: a.nota, loteId: a.lote_id ?? '', galpon: enLote, programado: !a.hecha && a.fecha >= hoy })
    } else if (!a.hecha) {
      ev.push({ id: `pesp-${a.id}`, categoria: 'pesaje', fecha: a.fecha, hasta: null, titulo: a.fecha < hoy ? 'Pesaje programado (atrasado)' : 'Pesaje programado', detalle: a.nota, loteId: a.lote_id ?? '', galpon: enLote, programado: true })
    }
  }
  // ── Ventas hechas, sin valores ──
  const TIPO_VENTA: Record<string, string> = { huevo: 'huevos', descarte: 'aves de descarte', pollas: 'pollas', gallinaza: 'gallinaza', otro: '' }
  for (const v of (ventasRes.data ?? []) as { id: string; origen: string; lote_id: string | null; fecha: string; tipo: string; cantidad: number; unidad: string; cliente: string | null }[]) {
    const cuanto = Number(v.cantidad).toLocaleString('es-CO')
    const que = v.tipo === 'gallinaza' || v.tipo === 'otro' ? `${v.unidad} ${TIPO_VENTA[v.tipo]}`.trim() : TIPO_VENTA[v.tipo] ?? v.tipo
    ev.push({ id: `ven-${v.origen}-${v.id}`, categoria: 'venta', fecha: v.fecha, hasta: null, titulo: `Venta de ${cuanto} ${que}`, detalle: v.cliente, loteId: v.lote_id ?? '', galpon: v.lote_id ? galpon(v.lote_id) : 'Toda la finca', programado: false })
  }

  // ── El ciclo de cada lote ──
  const refs = [...new Set(lotes.filter(l => l.referencia_id && l.fecha_nacimiento && (l.estado === 'preparacion' || l.estado === 'activo')).map(l => l.referencia_id as string))]
  const { data: fases } = refs.length
    ? await supabase.from('fases_alimento').select('*').in('linea_id', refs)
    : { data: [] as FaseAlimento[] }
  for (const l of lotes) {
    ev.push({ id: `ent-${l.id}`, categoria: 'entrada', fecha: l.fecha_inicio, hasta: null, titulo: `Entran ${l.aves_iniciales.toLocaleString('es-CO')} aves`, detalle: l.linea_genetica, loteId: l.id, galpon: l.nombre, programado: false })
    const vivo = l.estado === 'activo' || l.estado === 'preparacion'
    if (l.fecha_inicio_postura) {
      const esperado = l.estado === 'preparacion'
      ev.push({ id: `pos-${l.id}`, categoria: 'postura', fecha: l.fecha_inicio_postura, hasta: null, titulo: esperado ? 'Inicio de postura esperado' : 'Inicio de postura', detalle: null, loteId: l.id, galpon: l.nombre, programado: esperado })
    }
    if (vivo && l.fecha_salida_programada) {
      ev.push({ id: `salp-${l.id}`, categoria: 'salida', fecha: l.fecha_salida_programada, hasta: null, titulo: 'Salida programada', detalle: null, loteId: l.id, galpon: l.nombre, programado: true })
    }
    if (!vivo && l.fecha_fin) {
      ev.push({ id: `sal-${l.id}`, categoria: 'salida', fecha: l.fecha_fin, hasta: null, titulo: 'Salen las aves', detalle: null, loteId: l.id, galpon: l.nombre, programado: false })
      if (l.vacio_sanitario_hasta && l.vacio_sanitario_hasta > l.fecha_fin) {
        ev.push({ id: `vacio-${l.id}`, categoria: 'vacio', fecha: sumarDias(l.fecha_fin, 1), hasta: l.vacio_sanitario_hasta, titulo: 'Vacío sanitario', detalle: 'Limpieza y desinfección del galpón', loteId: l.id, galpon: l.nombre, programado: l.vacio_sanitario_hasta >= hoy })
      }
    }
    // Cambios de alimento por edad (en levante, y en postura si la guía los da por semanas, como Lohmann)
    if (vivo && l.referencia_id && l.fecha_nacimiento) {
      const propias = (fases ?? []).filter(f => f.linea_id === l.referencia_id && f.desde_semana != null)
      for (const f of propias) {
        const fecha = fechaDeSemanaDeVida(l.fecha_nacimiento, f.desde_semana!)
        if (fecha < l.fecha_inicio) continue
        ev.push({ id: `ali-${l.id}-${f.id}`, categoria: 'alimento', fecha, hasta: null, titulo: `Pasa a ${faseEnEspanol(f.nombre)}`, detalle: f.notas, loteId: l.id, galpon: l.nombre, programado: fecha >= hoy })
      }
    }
  }
  // ── Tareas y turnos: cada perfil ve los suyos; quien maneja los galpones ve los de todos (CB-116) ──
  const miembros = await obtenerMiembrosFinca(supabase, fincaId)
  const nombre = new Map(miembros.map(p => [p.id, p.full_name ?? 'Sin nombre']))
  const quien = (id: string | null) => (id && id === perfil.userId ? 'Tú' : nombre.get(id ?? '') ?? 'Sin responsable')
  let tareasQ = supabase.from('tareas_operarios').select('id, operario_id, descripcion, fecha, estado, labor').eq('finca_id', fincaId)
  if (!todos && perfil.userId) tareasQ = tareasQ.eq('operario_id', perfil.userId)
  const { data: tareas } = await todasLasFilas((d, h) => tareasQ.order('id').range(d, h))
  for (const t of tareas ?? []) {
    const hecha = t.estado === 'completada'
    ev.push({ id: `tar-${t.id}`, categoria: 'tarea', fecha: t.fecha, hasta: null, titulo: t.descripcion, detalle: quien(t.operario_id), loteId: '', galpon: 'Toda la finca', programado: !hecha })
  }
  let turnosQ = supabase.from('turnos_operarios').select('id, operario_id, fecha, hora_inicio, hora_fin, dias_semana, hasta, area').eq('finca_id', fincaId)
  if (!todos && perfil.userId) turnosQ = turnosQ.eq('operario_id', perfil.userId)
  const { data: turnos } = await turnosQ
  const desde = sumarDias(hoy, -60)
  const hasta = sumarDias(hoy, 120)
  for (const t of turnos ?? []) {
    const horas = `${t.hora_inicio.slice(0, 5)}${t.hora_fin ? '–' + t.hora_fin.slice(0, 5) : ''}`
    const fechas: string[] = []
    if (!t.dias_semana?.length) fechas.push(t.fecha)
    else for (let d = new Date(desde + 'T00:00:00').getTime(); d <= new Date(hasta + 'T00:00:00').getTime(); d += MS) {
      const f = aFechaLocal(new Date(d))
      const dia = ((new Date(f + 'T00:00:00').getDay() + 6) % 7) + 1
      if (t.dias_semana.includes(dia) && f >= t.fecha && (!t.hasta || f <= t.hasta)) fechas.push(f)
    }
    for (const f of fechas) ev.push({ id: `tur-${t.id}-${f}`, categoria: 'turno', fecha: f, hasta: null, titulo: `Turno ${horas}`, detalle: `${quien(t.operario_id)}${t.area ? ' · ' + t.area : ''}`, loteId: '', galpon: 'Toda la finca', programado: f >= hoy })
  }

  // ── Equipos e inventario: para quien maneja los galpones (CB-116) ──
  if (todos || perfil.verInventario) {
    const { data: equipos } = await supabase.from('equipos_aves').select('id, nombre, proximo_mantenimiento, lote_id, ubicacion').eq('finca_id', fincaId).not('proximo_mantenimiento', 'is', null)
    for (const e of equipos ?? []) {
      ev.push({ id: `eqp-${e.id}`, categoria: 'equipo', fecha: e.proximo_mantenimiento!, hasta: null, titulo: `Mantenimiento de ${e.nombre}`, detalle: null, loteId: e.lote_id ?? '', galpon: e.lote_id ? galpon(e.lote_id) : e.ubicacion || 'Toda la finca', programado: e.proximo_mantenimiento! >= hoy })
    }
    const { data: inv } = await supabase.from('inventario').select('id, nombre, fecha_vencimiento, cantidad_actual').eq('finca_id', fincaId).not('fecha_vencimiento', 'is', null).gt('cantidad_actual', 0)
    for (const i of inv ?? []) {
      ev.push({ id: `inv-${i.id}`, categoria: 'vencimiento', fecha: i.fecha_vencimiento!, hasta: null, titulo: `Vence ${i.nombre}`, detalle: null, loteId: '', galpon: 'Toda la finca', programado: i.fecha_vencimiento! >= hoy })
    }
  }

  // ── Vacunas del esquema que todavía no se han puesto (CB-114) ──
  if (todos) {
    const { data: esquema } = await dbGenerico(supabase).from('vacunas_finca').select('nombre, semana_vida, inventario_id').eq('finca_id', fincaId).eq('en_esquema', true)
    // CB-130: las dosis que hay en el Inventario de cada vacuna, para avisar si no alcanzan para las aves
    const idsInv = ((esquema ?? []) as { inventario_id: string | null }[]).map(v => v.inventario_id).filter((x): x is string => !!x)
    const dosisHay = new Map<string, number>()
    if (idsInv.length) {
      const { data: invs } = await supabase.from('inventario').select('id, cantidad_actual, unidad_medida, dosis_por_unidad').in('id', idsInv)
      for (const i of invs ?? []) dosisHay.set(i.id, Number(i.cantidad_actual) * (i.unidad_medida !== 'dosis' && Number(i.dosis_por_unidad) > 0 ? Number(i.dosis_por_unidad) : 1))
    }
    // CB-169: el mismo criterio de «Por vacunar»: cuenta lo registrado en el galpón y lo que las aves traían
    const lista = ((esquema ?? []) as { nombre: string; semana_vida: number | null; inventario_id: string | null }[])
      .map((v, orden) => ({ ...v, orden, en_esquema: true }))
    for (const l of lotes) {
      if (!l.fecha_nacimiento || !(l.aves_actuales > 0) || (l.estado !== 'activo' && l.estado !== 'preparacion')) continue
      for (const v of compararEsquema(lista, vacunasDe.get(l.id) ?? [], l, hoy).filas) {
        if (v.semana_vida == null || v.estado === 'aplicada') continue
        const fecha = fechaDeSemanaDeVida(l.fecha_nacimiento, v.semana_vida)
        ev.push({ id: `vesq-${l.id}-${normalizarVacuna(v.nombre)}`, categoria: 'vacuna', fecha, hasta: null, titulo: `${v.nombre}${v.estado === 'atrasada' ? ' (atrasada)' : ''}`, detalle: `Del esquema · semana ${v.semana_vida} de vida${avisoDosis(v.inventario_id ?? null, l.aves_actuales, l.nombre, dosisHay)}`, loteId: l.id, galpon: l.nombre, programado: true })
      }
    }
  }

  // ── Pagos de nómina: para quien ve la plata (CB-116) ──
  if (perfil.verDinero) {
    const { data: pagos } = await dbGenerico(supabase).from('pagos_nomina').select('id, perfil_id, fecha, completo').eq('finca_id', fincaId)
    for (const p of (pagos ?? []) as { id: string; perfil_id: string; fecha: string; completo: boolean }[]) {
      ev.push({ id: `nom-${p.id}`, categoria: 'nomina', fecha: p.fecha, hasta: null, titulo: `Pago de nómina · ${nombre.get(p.perfil_id) ?? 'Sin nombre'}`, detalle: p.completo ? null : 'Pago parcial', loteId: '', galpon: 'Toda la finca', programado: false })
    }
  }

  // Quien no maneja los galpones solo ve lo suyo y lo que le corresponde por su perfil
  const permitidas: Set<CategoriaCalendario> | null = todos ? null : new Set<CategoriaCalendario>([
    'tarea', 'turno',
    ...(perfil.verDinero ? ['venta', 'nomina'] as CategoriaCalendario[] : []),
    ...(perfil.verInventario ? ['equipo', 'vencimiento'] as CategoriaCalendario[] : []),
  ])
  return ev.filter(e => !permitidas || permitidas.has(e.categoria)).sort((a, b) => a.fecha.localeCompare(b.fecha))
}

/** ¿El evento cae (o sigue) en ese día? */
export function ocurreEn(e: EventoCalendario, fecha: string): boolean {
  return e.hasta ? e.fecha <= fecha && fecha <= e.hasta : e.fecha === fecha
}

/** CB-130: « · Faltan 400 dosis para vacunar las 1.400 aves del Galpón 2» si las dosis del Inventario no alcanzan */
export function avisoDosis(inventarioId: string | null, aves: number, galpon: string, dosisHay: Map<string, number>): string {
  if (!inventarioId || !dosisHay.has(inventarioId) || !(aves > 0)) return ''
  const faltan = Math.ceil(aves - dosisHay.get(inventarioId)!)
  return faltan > 0 ? ` · Faltan ${faltan.toLocaleString('es-CO')} dosis para vacunar las ${aves.toLocaleString('es-CO')} aves de ${galpon}` : ''
}
