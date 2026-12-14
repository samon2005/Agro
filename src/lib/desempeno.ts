/**
 * Desempeño y pago de cada operario en un periodo (reunión con Juliana, nov 2026).
 * Única fuente de estas cuentas: la página de Operarios y el cierre semanal leen
 * de aquí.
 *
 * El pago es un estimado por lo trabajado según cómo se le paga a cada uno. No
 * incluye prestaciones, aportes a seguridad social ni recargos: eso lo liquida el
 * contador con los valores de ley del año.
 */
export type PeriodoPago = 'mensual' | 'quincenal' | 'semanal' | 'diario' | 'por_hora' | 'por_tarea'
export type TipoContrato = 'indefinido' | 'fijo' | 'obra_labor' | 'prestacion_servicios' | 'jornal'

export const PERIODOS_PAGO: { v: PeriodoPago; t: string }[] = [
  { v: 'mensual', t: 'Mensual' },
  { v: 'quincenal', t: 'Quincenal' },
  { v: 'semanal', t: 'Semanal' },
  { v: 'diario', t: 'Por día (jornal)' },
  { v: 'por_hora', t: 'Por hora' },
  { v: 'por_tarea', t: 'Por tarea' },
]

export const CONTRATOS: { v: TipoContrato; t: string }[] = [
  { v: 'indefinido', t: 'Término indefinido' },
  { v: 'fijo', t: 'Término fijo' },
  { v: 'obra_labor', t: 'Obra o labor' },
  { v: 'prestacion_servicios', t: 'Prestación de servicios' },
  { v: 'jornal', t: 'Jornal (por días)' },
]

/**
 * Lo que dura un contrato a término fijo, en meses y días, contando el primero y
 * el último día (CB-61): 1 feb 2026 → 31 ene 2027 son 12 meses.
 */
export function duracionContrato(inicio: string, fin: string): string {
  const [ai, mi, di] = inicio.split('-').map(Number)
  const [af, mf, df] = fin.split('-').map(Number)
  const tras = new Date(af, mf - 1, df + 1)
  // El mismo día del mes, n meses después (31 ene + 1 mes = 28 feb)
  const masMeses = (n: number) => new Date(ai, mi - 1 + n, Math.min(di, new Date(ai, mi + n, 0).getDate()))
  let meses = (tras.getFullYear() - ai) * 12 + tras.getMonth() - (mi - 1)
  if (masMeses(meses) > tras) meses--
  const dias = Math.round((tras.getTime() - masMeses(meses).getTime()) / 86_400_000)
  return [
    meses > 0 ? `${meses} ${meses === 1 ? 'mes' : 'meses'}` : '',
    dias > 0 ? `${dias} ${dias === 1 ? 'día' : 'días'}` : '',
  ].filter(Boolean).join(' y ')
}

/** Qué falta en las fechas de un contrato a término fijo (CB-61); null si están bien */
export function errorFechasContrato(tipo: string | null, inicio: string | null, fin: string | null): string | null {
  // CB-89: todos los contratos llevan la fecha en que la persona empezó a trabajar
  if (!inicio) return 'Pon la fecha de inicio del trabajo'
  if (tipo !== 'fijo') return null
  if (!fin) return 'Pon la fecha de fin del contrato a término fijo'
  if (inicio > fin) return 'La fecha de inicio no puede ser después de la fecha de fin'
  return null
}

export interface TareaD { operario_id: string | null; fecha: string; estado: string; completada_en: string | null }
/**
 * Un turno: de una sola fecha (los de antes) o, desde CB-90, repetido cada semana en
 * dias_semana (1 = lunes … 7 = domingo) a partir de su fecha.
 */
export interface TurnoD { operario_id: string; fecha: string; hora_inicio: string; hora_fin: string | null; dias_semana?: number[] | null; hasta?: string | null }

/** Los días de la semana de los turnos (CB-90), de lunes a domingo */
export const DIAS_SEMANA: { n: number; letra: string; corto: string; largo: string }[] = [
  { n: 1, letra: 'L', corto: 'Lun', largo: 'Lunes' }, { n: 2, letra: 'M', corto: 'Mar', largo: 'Martes' },
  { n: 3, letra: 'X', corto: 'Mié', largo: 'Miércoles' }, { n: 4, letra: 'J', corto: 'Jue', largo: 'Jueves' },
  { n: 5, letra: 'V', corto: 'Vie', largo: 'Viernes' }, { n: 6, letra: 'S', corto: 'Sáb', largo: 'Sábado' },
  { n: 7, letra: 'D', corto: 'Dom', largo: 'Domingo' },
]

/** "16:00" → "4:00 pm"; "06:30" → "6:30 am" (CB-100) */
export function horaAmPm(hora: string): string {
  const [h, m] = hora.split(':').map(Number)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m ?? 0).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

/**
 * CB-105: lo que se escribe o se pega en una hora del turno, pasado a "HH:MM".
 * Acepta 24 horas ("20", "20:30", "2030"), y am/pm ("8 pm", "8:30 p. m.").
 * null si no es una hora (letras, 25, 99, minutos mayores de 59).
 */
export function leerHora(texto: string): string | null {
  const t = texto.toLowerCase().replace(/\./g, '').replace(/\s+/g, '')
  if (!t) return null
  const m = t.match(/^(\d{1,2})(?::?(\d{2}))?(am|pm|a|p)?$/)
  if (!m) return null
  let h = Number(m[1])
  const min = m[2] != null ? Number(m[2]) : 0
  const sufijo = m[3]?.[0]
  if (min > 59) return null
  if (sufijo === 'a' || sufijo === 'p') {
    if (h < 1 || h > 12) return null
    if (sufijo === 'a') h = h === 12 ? 0 : h
    else h = h === 12 ? 12 : h + 12
  } else if (h > 23) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** El horario de un turno: "4:00 am - 5:00 pm"; sin salida, solo la entrada */
export function textoHorario(inicio: string, fin: string | null): string {
  return fin ? `${horaAmPm(inicio)} - ${horaAmPm(fin)}` : horaAmPm(inicio)
}

/** 1 = lunes … 7 = domingo, de una fecha YYYY-MM-DD */
export function diaSemana(fecha: string): number {
  const d = new Date(fecha + 'T00:00:00').getDay()
  return d === 0 ? 7 : d
}

/** "Lun, Mié y Vie"; "Todos los días" con los siete */
export function textoDias(dias: number[]): string {
  if (dias.length === 7) return 'Todos los días'
  const n = DIAS_SEMANA.filter(d => dias.includes(d.n)).map(d => d.corto)
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n.join('')
}

/**
 * Cada turno convertido en sus días de trabajo entre desde y hasta. El que se repite
 * por días de la semana va desde su fecha y, si la persona tiene contrato a término
 * fijo, hasta el fin del contrato (finDe). Un turno editado (CB-104) termina en su
 * fecha `hasta`.
 */
export function expandirTurnos(turnos: TurnoD[], desde: string, hasta: string, finDe: (operarioId: string) => string | null = () => null): TurnoD[] {
  const out: TurnoD[] = []
  for (const t of turnos) {
    if (!t.dias_semana?.length) {
      if (t.fecha >= desde && t.fecha <= hasta) out.push(t)
      continue
    }
    const fin = finDe(t.operario_id)
    let tope = fin && fin < hasta ? fin : hasta
    if (t.hasta && t.hasta < tope) tope = t.hasta
    const d = new Date((t.fecha > desde ? t.fecha : desde) + 'T00:00:00')
    for (;;) {
      const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (f > tope) break
      if (t.dias_semana.includes(diaSemana(f))) out.push({ ...t, fecha: f, dias_semana: null })
      d.setDate(d.getDate() + 1)
    }
  }
  return out
}
export interface OperarioD { id: string; pago_monto: number | null; pago_periodo: string | null }

export interface Desempeno {
  asignadas: number
  hechas: number
  /** Hechas el mismo día que tocaban (o antes) */
  aTiempo: number
  /** Ya pasó su día y no se hicieron */
  atrasadas: number
  /** Hechas de las asignadas, en % (null sin tareas) */
  cumplimiento: number | null
  diasTrabajados: number
  horas: number
  /** Lo que toca pagar por lo trabajado (null si no tiene pago anotado) */
  pago: number | null
  /** Cómo se sacó el pago, en palabras */
  comoPago: string
}

/** Horas entre dos horas del día ("06:00", "14:30"); si la salida es menor, pasó la medianoche */
export function horasTurno(inicio: string, fin: string | null): number {
  if (!fin) return 0
  const m = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0) }
  let d = m(fin) - m(inicio)
  if (d < 0) d += 24 * 60
  return Math.round((d / 60) * 100) / 100
}

/** Días calendario entre dos fechas YYYY-MM-DD, contando ambas */
export function diasEntre(desde: string, hasta: string): number {
  const ms = new Date(hasta + 'T00:00:00').getTime() - new Date(desde + 'T00:00:00').getTime()
  return Math.max(0, Math.round(ms / 86400000) + 1)
}

const DIAS_PERIODO: Partial<Record<PeriodoPago, number>> = { mensual: 30, quincenal: 15, semanal: 7 }

export function desempenoOperario(op: OperarioD, tareas: TareaD[], turnos: TurnoD[], desde: string, hasta: string, hoy: string): Desempeno {
  const t = tareas.filter(x => x.operario_id === op.id && x.fecha >= desde && x.fecha <= hasta)
  const hechas = t.filter(x => x.estado === 'completada')
  const aTiempo = hechas.filter(x => !x.completada_en || x.completada_en.slice(0, 10) <= x.fecha).length
  const atrasadas = t.filter(x => x.estado !== 'completada' && x.fecha < hoy).length
  const tu = turnos.filter(x => x.operario_id === op.id && x.fecha >= desde && x.fecha <= hasta)
  const diasTrabajados = new Set(tu.map(x => x.fecha)).size
  const horas = Math.round(tu.reduce((s, x) => s + horasTurno(x.hora_inicio, x.hora_fin), 0) * 100) / 100

  const monto = op.pago_monto != null ? Number(op.pago_monto) : null
  const periodo = op.pago_periodo as PeriodoPago | null
  let pago: number | null = null
  let comoPago = 'Sin pago anotado'
  if (monto != null && periodo) {
    const base = DIAS_PERIODO[periodo]
    if (base) {
      const dias = diasEntre(desde, hasta)
      pago = (monto / base) * dias
      comoPago = `${dias} ${dias === 1 ? 'día' : 'días'} del periodo de ${base}`
    } else if (periodo === 'diario') {
      pago = monto * diasTrabajados
      comoPago = `${diasTrabajados} ${diasTrabajados === 1 ? 'día' : 'días'} con turno`
    } else if (periodo === 'por_hora') {
      pago = monto * horas
      comoPago = `${horas.toLocaleString('es-CO')} h en turnos`
    } else if (periodo === 'por_tarea') {
      pago = monto * hechas.length
      comoPago = `${hechas.length} ${hechas.length === 1 ? 'tarea hecha' : 'tareas hechas'}`
    }
    if (pago != null) pago = Math.round(pago)
  }

  return {
    asignadas: t.length,
    hechas: hechas.length,
    aTiempo,
    atrasadas,
    cumplimiento: t.length ? Math.round((hechas.length / t.length) * 100) : null,
    diasTrabajados,
    horas,
    pago,
    comoPago,
  }
}

/** Las tareas de toda la finca en un periodo, para el cierre semanal */
export function tareasDelPeriodo(tareas: TareaD[], desde: string, hasta: string, hoy: string) {
  const t = tareas.filter(x => x.fecha >= desde && x.fecha <= hasta)
  const hechas = t.filter(x => x.estado === 'completada').length
  return {
    asignadas: t.length,
    hechas,
    atrasadas: t.filter(x => x.estado !== 'completada' && x.fecha < hoy).length,
    cumplimiento: t.length ? Math.round((hechas / t.length) * 100) : null,
  }
}
