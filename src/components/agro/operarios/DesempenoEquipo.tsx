'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { useVerDinero } from '@/components/agro/RolProvider'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { CurrencyInput } from '@/components/ui/currency-input'
import { desempenoOperario, expandirTurnos, PERIODOS_PAGO, CONTRATOS, duracionContrato, type TareaD, type TurnoD } from '@/lib/desempeno'
import { NOMBRE_ROL, type RolFinca } from '@/lib/roles'
import { hoyLocal } from '@/lib/fechas'
import { sumarDias, lunesDe } from '@/lib/cierreSemanal'
import { BarraExportar } from '@/components/ui/barra-exportar'
import { cn } from '@/lib/utils'
import LaboresRegistradas, { useLabores } from '@/components/agro/labores/LaboresRegistradas'
import { LABORES, horaDe, promediosLabores } from '@/lib/labores'

type Operario = {
  id: string
  full_name: string | null
  rol: RolFinca
  activo: boolean
  pago_monto: number | null
  pago_periodo: string | null
  tipo_contrato?: string | null
  fecha_inicio_contrato?: string | null
  fecha_fin_contrato?: string | null
}

/** Un pago de nómina anotado con el botón Pagar (CB-22, migración 100) */
type PagoNomina = { perfil_id: string; monto: number; completo: boolean; fecha: string }

function fechaCorta(f: string) {
  return new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ de /g, ' ')
}

/** "10 dic" */
function fechaDiaMes(f: string) {
  return new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace(/ de /g, ' ').replace('.', '')
}

type Rango = 'semana' | 'quincena' | 'mes' | 'otro'

function cop(n: number) {
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
}

/** El rango de fechas de cada opción, hasta hoy */
function rangoDe(r: Rango, hoy: string): [string, string] {
  if (r === 'semana') return [lunesDe(hoy), hoy]
  const [y, m, d] = hoy.split('-').map(Number)
  const mes = `${y}-${String(m).padStart(2, '0')}`
  if (r === 'quincena') return [d <= 15 ? `${mes}-01` : `${mes}-16`, hoy]
  if (r === 'mes') return [`${mes}-01`, hoy]
  return [sumarDias(hoy, -29), hoy]
}

/**
 * Nómina del equipo en un periodo, en dos pestañas (CB-22):
 * - Desempeño: tareas hechas, a tiempo, atrasadas, días y horas de turno, y cuánto
 *   demora cada labor con los animales (CB-30).
 * - Pago (solo quien ve la plata): contrato y pago, lo que toca pagar, lo pagado
 *   con el botón Pagar (se puede pagar por partes) y el saldo.
 * Las cuentas están en lib/desempeno.
 */
export default function DesempenoEquipo({ fincaId, fincaNombre, operarios }: { fincaId: string; fincaNombre: string; operarios: Operario[] }) {
  const hoy = hoyLocal()
  const verDinero = useVerDinero()
  const [pestana, setPestana] = useState<'desempeno' | 'pago'>('desempeno')
  const [rango, setRango] = useState<Rango>('quincena')
  const [desdeOtro, setDesdeOtro] = useState(sumarDias(hoy, -29))
  const [hastaOtro, setHastaOtro] = useState(hoy)
  const [desde, hasta] = rango === 'otro' ? [desdeOtro, hastaOtro] : rangoDe(rango, hoy)
  const [datos, setDatos] = useState<{ clave: string; tareas: TareaD[]; turnos: TurnoD[] } | null>(null)
  const [pagos, setPagos] = useState<PagoNomina[]>([])
  const [versionPagos, setVersionPagos] = useState(0)
  const [pagando, setPagando] = useState<{ op: Operario; saldo: number } | null>(null)
  const clave = `${fincaId}|${desde}|${hasta}`
  const verPago = verDinero && pestana === 'pago'
  const labores = useLabores(fincaId, desde, hasta)

  useEffect(() => {
    let vigente = true
    const supabase = createClient()
    Promise.all([
      supabase.from('tareas_operarios').select('operario_id, fecha, estado, completada_en')
        .eq('finca_id', fincaId).gte('fecha', desde).lte('fecha', hasta).limit(5000),
      // Los turnos por días de la semana (CB-90) empiezan antes del periodo: se traen todos hasta su fin
      supabase.from('turnos_operarios').select('operario_id, fecha, hora_inicio, hora_fin, dias_semana, hasta')
        .eq('finca_id', fincaId).lte('fecha', hasta).limit(5000),
    ]).then(([t, u]) => {
      if (vigente) setDatos({ clave: `${fincaId}|${desde}|${hasta}`, tareas: (t.data ?? []) as TareaD[], turnos: (u.data ?? []) as TurnoD[] })
    })
    return () => { vigente = false }
  }, [fincaId, desde, hasta])

  // Los pagos anotados para este mismo periodo
  useEffect(() => {
    if (!verDinero) return
    let vigente = true
    dbGenerico(createClient()).from('pagos_nomina').select('perfil_id, monto, completo, fecha')
      .eq('finca_id', fincaId).eq('desde', desde).eq('hasta', hasta)
      .then(({ data }) => { if (vigente) setPagos(((data ?? []) as PagoNomina[]).map(p => ({ ...p, monto: Number(p.monto) }))) })
    return () => { vigente = false }
  }, [fincaId, desde, hasta, verDinero, versionPagos])
  const recargarPagos = useCallback(() => setVersionPagos(v => v + 1), [])

  const filas = useMemo(() => {
    if (!datos) return []
    return operarios.map(op => {
      const finDe = (id: string) => { const o = operarios.find(x => x.id === id); return o?.tipo_contrato === 'fijo' ? o.fecha_fin_contrato ?? null : null }
      const d = desempenoOperario(op, datos.tareas, expandirTurnos(datos.turnos, desde, hasta, finDe), desde, hasta, hoy)
      const mios = pagos.filter(p => p.perfil_id === op.id)
      const pagado = mios.reduce((s, p) => s + p.monto, 0)
      const completo = mios.some(p => p.completo)
      // CB-107: cada pago con su fecha, del más viejo al más nuevo
      const fechasPago = mios.map(p => p.fecha).sort()
      const saldo = completo || d.pago == null ? 0 : Math.max(0, d.pago - pagado)
      // Atrasado: el periodo ya terminó y quedó saldo sin pagar
      const atrasado = saldo > 0 && hasta < hoy
      return { op, d, pagado, completo, saldo, atrasado, fechasPago }
    })
  }, [datos, operarios, pagos, desde, hasta, hoy])
  const imprimir = useRef<HTMLDivElement>(null)
  const cargando = !datos || datos.clave !== clave
  const total = filas.reduce((s, f) => s + (f.d.pago ?? 0), 0)
  const totalPagado = filas.reduce((s, f) => s + f.pagado, 0)
  const totalSaldo = filas.reduce((s, f) => s + f.saldo, 0)

  const nombrePeriodo = (v: string | null) => PERIODOS_PAGO.find(p => p.v === v)?.t ?? '—'
  const nombreContrato = (v: string | null | undefined) => CONTRATOS.find(c => c.v === v)?.t ?? '—'
  const finContrato = (op: Operario) => op.tipo_contrato === 'fijo' && op.fecha_fin_contrato
    ? (op.fecha_fin_contrato < hoy ? `Vencido el ${fechaCorta(op.fecha_fin_contrato)}` : `Termina: ${fechaCorta(op.fecha_fin_contrato)}`)
    : null
  // CB-61: "1 feb 2026 → 31 ene 2027 · 12 meses"; los contratos de antes no tienen inicio
  const fechasContrato = (op: Operario) => op.tipo_contrato === 'fijo' && op.fecha_inicio_contrato && op.fecha_fin_contrato
    ? `${fechaCorta(op.fecha_inicio_contrato)} → ${fechaCorta(op.fecha_fin_contrato)} · ${duracionContrato(op.fecha_inicio_contrato, op.fecha_fin_contrato)}`
    // CB-89: los demás contratos muestran desde cuándo trabaja
    : op.fecha_inicio_contrato ? `Inicio del trabajo: ${fechaCorta(op.fecha_inicio_contrato)}` : null
  const columnas = verPago ? 6 : 5

  return (
    <div ref={imprimir} className="space-y-4">
      {verDinero && (
        <div className="inline-flex rounded-lg bg-gray-100 p-1">
          {([['desempeno', 'Desempeño'], ['pago', 'Pago']] as const).map(([v, t]) => (
            <button key={v} onClick={() => setPestana(v)}
              className={cn('rounded-md px-4 py-1.5 text-sm font-medium', pestana === v ? 'bg-white text-green-800 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        {([['semana', 'Esta semana'], ['quincena', 'Esta quincena'], ['mes', 'Este mes'], ['otro', 'Otras fechas']] as [Rango, string][]).map(([v, t]) => (
          <button key={v} onClick={() => setRango(v)}
            className={cn('rounded-full px-3 py-1.5 text-sm', rango === v ? 'bg-green-700 text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50')}>
            {t}
          </button>
        ))}
        {rango === 'otro' && (
          <span className="flex items-center gap-2 text-sm">
            <input type="date" value={desdeOtro} max={hastaOtro} onChange={e => setDesdeOtro(e.target.value)} className="h-8 rounded-md border border-gray-200 px-2" />
            a
            <input type="date" value={hastaOtro} min={desdeOtro} max={hoy} onChange={e => setHastaOtro(e.target.value)} className="h-8 rounded-md border border-gray-200 px-2" />
          </span>
        )}
      </div>

      <div className="superficie overflow-x-auto rounded-2xl">
        <table className={cn('w-full text-sm', verPago ? 'min-w-[820px]' : 'min-w-[620px]')}>
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
              <th className="px-3 py-2 font-medium">Persona</th>
              {verPago ? (
                <>
                  <th className="px-3 py-2 font-medium">Contrato y pago</th>
                  <th className="px-3 py-2 text-right font-medium">Toca pagar</th>
                  <th className="px-3 py-2 text-right font-medium">Pagado</th>
                  <th className="px-3 py-2 text-right font-medium">Saldo</th>
                  <th className="px-3 py-2" />
                </>
              ) : (
                <>
                  <th className="px-3 py-2 font-medium">Tareas hechas</th>
                  <th className="px-3 py-2 font-medium">A tiempo</th>
                  <th className="px-3 py-2 font-medium">Atrasadas</th>
                  <th className="px-3 py-2 font-medium">Días · horas</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan={columnas} className="px-3 py-6 text-center text-gray-400">Cargando…</td></tr>
            ) : filas.length === 0 ? (
              <tr><td colSpan={columnas} className="px-3 py-6 text-center text-gray-400">Sin personas en el equipo</td></tr>
            ) : filas.map(({ op, d, pagado, completo, saldo, atrasado, fechasPago }) => (
              <tr key={op.id} className={cn('border-b border-gray-50', !op.activo && 'text-gray-400')}>
                <td className="px-3 py-2.5">
                  <p className="font-medium text-gray-900">
                    {op.full_name ?? '—'}
                    {verPago && atrasado && <span className="ml-2 rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">Pago atrasado</span>}
                  </p>
                  <p className="text-xs text-gray-500">{NOMBRE_ROL[op.rol]}{!op.activo && ' · inactivo'}</p>
                </td>
                {verPago ? (
                  <>
                    <td className="px-3 py-2.5 text-gray-600">
                      <p>{nombreContrato(op.tipo_contrato)}</p>
                      {fechasContrato(op) && <p className="text-xs text-gray-600">{fechasContrato(op)}</p>}
                      {finContrato(op) && (!fechasContrato(op) || op.fecha_fin_contrato! < hoy) && <p className={cn('text-xs', op.fecha_fin_contrato! < hoy ? 'font-medium text-red-700' : 'text-gray-500')}>{finContrato(op)}</p>}
                      <p className="text-xs text-gray-500">{op.pago_monto ? `${cop(Number(op.pago_monto))} · ${nombrePeriodo(op.pago_periodo).toLowerCase()}` : 'Sin pago anotado'}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {d.pago != null ? <><p className="font-medium text-gray-900">{cop(d.pago)}</p><p className="text-xs text-gray-500">{d.comoPago}</p></> : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {pagado ? <><p>{cop(pagado)}</p><p className="text-xs text-gray-500">{fechasPago.length === 1 ? 'el ' : 'los días '}{fechasPago.map(fechaDiaMes).join(', ')}</p></> : <span className="text-gray-400">—</span>}
                    </td>
                    <td className={cn('px-3 py-2.5 text-right', saldo > 0 && 'font-medium', atrasado && 'text-red-700')}>
                      {completo ? <span className="text-green-700">Pagado</span> : d.pago == null ? <span className="text-gray-400">—</span> : cop(saldo)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {saldo > 0 && (
                        <Button size="sm" variant="outline" className="text-xs" onClick={() => setPagando({ op, saldo })}>Pagar</Button>
                      )}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-3 py-2.5">
                      {d.asignadas ? <>{d.hechas} de {d.asignadas} <span className={cn('ml-1 rounded-full px-1.5 py-0.5 text-xs',
                        (d.cumplimiento ?? 0) >= 90 ? 'bg-green-100 text-green-800' : (d.cumplimiento ?? 0) >= 70 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700')}>{d.cumplimiento}%</span></> : <span className="text-gray-400">Sin tareas</span>}
                    </td>
                    <td className="px-3 py-2.5">{d.hechas ? `${d.aTiempo} de ${d.hechas}` : '—'}</td>
                    <td className={cn('px-3 py-2.5', d.atrasadas > 0 && 'font-medium text-red-700')}>{d.atrasadas}</td>
                    <td className="px-3 py-2.5">{d.diasTrabajados} {d.diasTrabajados === 1 ? 'día' : 'días'} · {d.horas.toLocaleString('es-CO')} h</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
          {verPago && !cargando && filas.length > 0 && (
            <tfoot>
              <tr className="text-sm">
                <td colSpan={2} className="px-3 py-2.5 font-medium text-gray-700">Total del periodo</td>
                <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{cop(total)}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{cop(totalPagado)}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{cop(totalSaldo)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {!verPago && <LaboresRegistradas labores={labores} />}

      {verPago && (
        <p className="text-xs text-gray-500">
          Es un estimado por lo trabajado del {desde} al {hasta}: los sueldos fijos van por los días del periodo, el jornal por los días con turno,
          el pago por hora con las horas de los turnos y el pago por tarea con las tareas hechas. No incluye prestaciones, aportes a salud y
          pensión, horas extra ni recargos: eso lo liquida el contador con los valores de ley del año. Los pagos se anotan para este mismo periodo;
          sale &quot;Pago atrasado&quot; cuando el periodo ya terminó y quedó saldo. Cada pago lleva el día en que se hizo y entra a Finanzas como Mano de obra en esa fecha.
        </p>
      )}

      {!cargando && filas.length > 0 && (
        <BarraExportar
          titulo={`${verPago ? 'Pago' : 'Desempeño'} · ${fincaNombre}`}
          subtitulo={`Del ${desde} al ${hasta}`}
          imprimir={imprimir}
          hojas={() => [verPago ? {
            nombre: 'Pago',
            columnas: ['Persona', 'Rol', 'Contrato', 'Empieza', 'Termina', 'Forma de pago', 'Monto', 'Toca pagar', 'Cómo se calculó', 'Pagado', 'Fechas de pago', 'Saldo', 'Atrasado'],
            filas: filas.map(({ op, d, pagado, saldo, atrasado, fechasPago }) => [op.full_name ?? '', NOMBRE_ROL[op.rol], nombreContrato(op.tipo_contrato),
              op.fecha_inicio_contrato ?? '', op.tipo_contrato === 'fijo' ? (op.fecha_fin_contrato ?? '') : '', nombrePeriodo(op.pago_periodo), op.pago_monto ?? '', d.pago ?? '', d.comoPago,
              pagado, fechasPago.join(', '), saldo, atrasado ? 'Sí' : 'No']),
          } : {
            nombre: 'Desempeño',
            columnas: ['Persona', 'Rol', 'Tareas asignadas', 'Hechas', 'A tiempo', 'Atrasadas', 'Días', 'Horas'],
            filas: filas.map(({ op, d }) => [op.full_name ?? '', NOMBRE_ROL[op.rol], d.asignadas, d.hechas, d.aTiempo, d.atrasadas, d.diasTrabajados, d.horas]),
          }, ...(verPago || !labores?.length ? [] : [{
            nombre: 'Duración promedio',
            columnas: ['Labor', 'Veces', 'Promedio (min)', 'La más corta (min)', 'La más larga (min)'],
            filas: promediosLabores(labores).map(p => [LABORES[p.labor].t, p.veces, Math.round(p.promedio), p.corta, p.larga]),
          }, {
            nombre: 'Labores',
            columnas: ['Fecha', 'Labor', 'Persona', 'Galpón', 'Inicio', 'Fin', 'Duración (min)', 'Corregida por'],
            filas: labores.map(l => [l.fecha, LABORES[l.labor].t, l.persona ?? '', l.lugar ?? '', horaDe(l.inicio), l.fin ? horaDe(l.fin) : 'En curso', l.duracion_min ?? '', l.corregida_por ?? '']),
          }])]}
        />
      )}

      {pagando && (
        <PagarModal fincaId={fincaId} desde={desde} hasta={hasta} op={pagando.op} saldo={pagando.saldo}
          onClose={() => setPagando(null)} onPagado={() => { setPagando(null); recargarPagos() }} />
      )}
    </div>
  )
}

/** Anotar un pago de nómina: cuánto se pagó y si fue el pago completo del periodo */
function PagarModal({ fincaId, desde, hasta, op, saldo, onClose, onPagado }: {
  fincaId: string; desde: string; hasta: string; op: Operario; saldo: number
  onClose: () => void; onPagado: () => void
}) {
  const [monto, setMonto] = useState(String(saldo))
  const [completo, setCompleto] = useState(true)
  const [guardando, setGuardando] = useState(false)
  // CB-107: el día en que se pagó; sale hoy y se cambia a un día pasado
  const hoy = hoyLocal()
  const [fecha, setFecha] = useState(hoy)
  const valor = Number(monto) || 0
  const inicio = op.fecha_inicio_contrato ?? null
  const errorFecha = !fecha ? 'Pon la fecha del pago'
    : fecha > hoy ? 'La fecha del pago no puede ser futura'
    : inicio && fecha < inicio ? `Es antes del inicio del trabajo (${fechaCorta(inicio)})` : null

  async function guardar() {
    if (valor <= 0) { toast.error('Escribe cuánto se pagó'); return }
    if (errorFecha) { toast.error(errorFecha); return }
    if (valor > saldo && !confirm(`Vas a pagar ${cop(valor)} y el saldo es ${cop(saldo)}. ¿Seguro?`)) return
    setGuardando(true)
    const { error } = await dbGenerico(createClient()).from('pagos_nomina')
      .insert({ finca_id: fincaId, perfil_id: op.id, desde, hasta, fecha, monto: valor, completo: completo || valor >= saldo })
    setGuardando(false)
    if (error) { toast.error('No se pudo anotar el pago'); return }
    const queda = Math.max(0, saldo - valor)
    toast.success(completo || queda === 0 ? `Pago completo de ${op.full_name ?? 'la persona'}` : `Pago anotado: queda un saldo de ${cop(queda)}`)
    onPagado()
  }

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Pagar a {op.full_name ?? 'la persona'}</DialogTitle>
          <p className="text-sm text-gray-500">Del {desde} al {hasta} · saldo {cop(saldo)}</p>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Cuánto se pagó</Label>
            <CurrencyInput value={monto} onValueChange={v => { setMonto(v); setCompleto((Number(v) || 0) >= saldo) }} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="fecha-pago">Fecha del pago</Label>
            <div className="flex gap-2">
              <Input id="fecha-pago" type="date" max={hoy} min={inicio ?? undefined} value={fecha} onChange={e => setFecha(e.target.value)} className="flex-1" aria-invalid={!!errorFecha || undefined} />
              <Button type="button" size="sm" variant={fecha === hoy ? 'default' : 'outline'} className={cn('shrink-0', fecha === hoy && 'bg-green-700 text-white hover:bg-green-800')} onClick={() => setFecha(hoy)}>Hoy</Button>
            </div>
            {errorFecha
              ? <p className="text-xs text-red-600">{errorFecha}</p>
              : <p className="text-xs text-gray-500">Entra a Finanzas como Mano de obra en esta fecha.</p>}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-green-700" checked={completo} onChange={e => setCompleto(e.target.checked)} />
            Es el pago completo del periodo
          </label>
          {!completo && valor > 0 && valor < saldo && (
            <p className="text-xs text-gray-500">Queda un saldo de {cop(saldo - valor)}.</p>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={guardar} disabled={guardando} className="bg-green-700 text-white hover:bg-green-800">
            {guardando ? 'Guardando…' : 'Anotar pago'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
