'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { faseSugerida, type FaseAlimento } from '@/lib/programaAlimento'
import { semanaDeVida } from '@/lib/referencias'
import { useFinca } from './FincaProvider'
import { useRolFinca, useSeccionesCategoria } from './RolProvider'
import { permisos, seccionDeRuta } from '@/lib/roles'
import { Badge } from '@/components/ui/badge'
import { aFechaLocal } from '@/lib/fechas'
import { Ic } from '@/components/ui/icon'
import { esDeInventario } from '@/lib/inventario'
import { cargarProgramadas, DIAS_AVISO_PROGRAMADA } from '@/lib/programadas'
import { consumoDefinido, diaMes, DIAS_AVISO_CONSUMO, type FilaConsumo } from '@/lib/vigenciaConsumo'
import { sumarDias } from '@/lib/cierreSemanal'
import { dbGenerico } from '@/lib/especiesConfig'
import { LABORES, alCambiarLabores, horaDe, quedoEnCurso, type Labor } from '@/lib/labores'
import { cargarAlimentosSinPrecio, quienYCuando } from '@/lib/precioAlimento'
import { faseEnEspanol } from '@/lib/programaAlimento'

type Notificacion = { tipo: 'stock' | 'equipo' | 'recoleccion' | 'postura' | 'ventas' | 'tarea' | 'programada' | 'consumo' | 'precio'; mensaje: string; href: string }

export default function NotificacionesPanel() {
  const { fincaActual } = useFinca()
  const rol = useRolFinca()
  const secCategoria = useSeccionesCategoria()
  const [abierto, setAbierto] = useState(false)
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])

  const cargar = useCallback(async () => {
    if (!fincaActual) return
    const supabase = createClient()
    const notifs: Notificacion[] = []

    // Las tareas propias de hoy o atrasadas
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const [{ data: todas }, { data: enCurso }] = await Promise.all([
        supabase.from('tareas_operarios').select('id, fecha, hora_inicio, descripcion, labor, estado')
          .eq('finca_id', fincaActual.id).eq('operario_id', user.id).neq('estado', 'completada').lte('fecha', aFechaLocal()).order('fecha').order('hora_inicio'),
        dbGenerico(supabase).from('labores_animales').select('*').eq('finca_id', fincaActual.id).is('fin', null),
      ])
      // CB-30: la labor que no se finalizó, al terminar el día. A la persona y a quien corrige.
      const corrige = permisos(rol, secCategoria).corregirLabores
      for (const l of ((enCurso ?? []) as Labor[]).filter(x => quedoEnCurso(x) && (corrige || x.operario_id === user.id))) {
        const cuando = `${horaDe(l.inicio)}${l.fecha < aFechaLocal() ? ` del ${diaMes(l.fecha)}` : ''}`
        notifs.push({
          tipo: 'tarea',
          mensaje: l.operario_id === user.id
            ? `No has finalizado ${LABORES[l.labor].b === 'labor' ? 'una labor' : `la labor de ${LABORES[l.labor].b}`}${l.lugar ? ` en ${l.lugar}` : ''}: sigue en curso desde las ${cuando}`
            : `${l.persona ?? 'Una persona del equipo'} no finalizó ${LABORES[l.labor].b === 'labor' ? 'una labor' : `la labor de ${LABORES[l.labor].b}`}${l.lugar ? ` en ${l.lugar}` : ''}: en curso desde las ${cuando}`,
          href: '/operarios?tarea=' + (l.tarea_id ?? ''),
        })
      }
      // El recordatorio de cada labor, a su hora: abre la tarea con su botón Iniciar
      const horaYa = new Date().toTimeString().slice(0, 5)
      const toca = (x: { labor: string | null; estado: string; fecha: string; hora_inicio: string | null }) =>
        !!x.labor && x.estado === 'pendiente' && (x.fecha < aFechaLocal() || !x.hora_inicio || x.hora_inicio.slice(0, 5) <= horaYa)
      for (const x of (todas ?? []).filter(toca)) {
        notifs.push({
          tipo: 'tarea',
          mensaje: `${x.descripcion}${x.hora_inicio ? ` (${x.hora_inicio.slice(0, 5)})` : ''}${x.fecha < aFechaLocal() ? ', atrasada' : ''}: toca aquí para iniciar ${LABORES[x.labor!].b === 'labor' ? 'la labor' : LABORES[x.labor!].b}`,
          href: `/operarios?tarea=${x.id}`,
        })
      }
      const tareas = (todas ?? []).filter(x => !x.labor)
      const atrasadas = (tareas ?? []).filter(x => x.fecha < aFechaLocal()).length
      if ((tareas ?? []).length > 0) {
        notifs.push({
          tipo: 'tarea',
          mensaje: `Tienes ${(tareas ?? []).length} tarea${(tareas ?? []).length === 1 ? '' : 's'} pendiente${(tareas ?? []).length === 1 ? '' : 's'}${atrasadas ? ` (${atrasadas} atrasada${atrasadas === 1 ? '' : 's'})` : ' para hoy'}`,
          href: '/operarios',
        })
      }
    }

    const { data: inventario } = await supabase
      .from('inventario')
      .select('nombre, cantidad_actual, cantidad_minima, tipo_alimento_aves_id, tipo_alimento_cerdos_id, tipo_alimento_pollo_id, inventario_categorias(nombre)')
      .eq('finca_id', fincaActual.id)

    // CB-24: el huevo y el alimento ya no son del Inventario (sus avisos salen de Alimento)
    for (const item of ((inventario ?? []) as unknown as { nombre: string; cantidad_actual: number; cantidad_minima: number }[]).filter(esDeInventario)) {
      if (item.cantidad_minima > 0 && item.cantidad_actual <= item.cantidad_minima) {
        notifs.push({ tipo: 'stock', mensaje: `Stock bajo: ${item.nombre}`, href: '/inventario' })
      }
    }

    const especies = (fincaActual.tipo_produccion ?? []) as string[]
    const hoy = new Date()
    const en7dias = new Date(); en7dias.setDate(hoy.getDate() + 7)

    async function chequearEquipos(tabla: 'equipos_aves' | 'equipos_cerdos' | 'equipos_pollo') {
      const { data } = await supabase.from(tabla).select('nombre, proximo_mantenimiento').eq('finca_id', fincaActual!.id)
      for (const eq of data ?? []) {
        if (!eq.proximo_mantenimiento) continue
        const fecha = new Date(eq.proximo_mantenimiento + 'T00:00:00')
        if (fecha <= en7dias) {
          notifs.push({
            tipo: 'equipo',
            mensaje: fecha < hoy ? `Mantenimiento vencido: ${eq.nombre}` : `Mantenimiento próximo: ${eq.nombre}`,
            href: '/inventario',
          })
        }
      }
    }

    const tareas: Promise<void>[] = []
    if (especies.includes('aves_ponedoras')) tareas.push(chequearEquipos('equipos_aves'))
    if (especies.includes('cerdos')) tareas.push(chequearEquipos('equipos_cerdos'))
    if (especies.includes('pollo_engorde')) tareas.push(chequearEquipos('equipos_pollo'))
    await Promise.all(tareas)

    // CB-29 y CB-33: visitas del veterinario y pesajes programados, unos días antes
    if (especies.includes('aves_ponedoras')) {
      const limite = new Date(); limite.setDate(hoy.getDate() + DIAS_AVISO_PROGRAMADA)
      const [programadas, { data: vets }, { data: lotesProg }] = await Promise.all([
        cargarProgramadas(supabase, fincaActual.id),
        supabase.from('veterinarios').select('id, nombre').eq('finca_id', fincaActual.id),
        supabase.from('lotes_aves').select('id, nombre').eq('finca_id', fincaActual.id),
      ])
      const hoyTxt = aFechaLocal(); const limTxt = aFechaLocal(limite)
      for (const a of programadas) {
        if (a.hecha || a.fecha > limTxt) continue
        // Las visitas pasadas no se marcan hechas: solo avisan hasta su día
        if (a.tipo === 'visita_veterinario' && a.fecha < hoyTxt) continue
        const cuando = a.fecha < hoyTxt ? 'atrasado desde el' : a.fecha === hoyTxt ? 'hoy,' : 'el'
        const fecha = new Date(a.fecha + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
        notifs.push(a.tipo === 'visita_veterinario'
          ? { tipo: 'programada', mensaje: `Visita de ${(vets ?? []).find(v => v.id === a.veterinario_id)?.nombre ?? 'veterinario'} ${cuando} ${fecha}`, href: '/calendario' }
          : { tipo: 'programada', mensaje: `Pesaje programado ${cuando} ${fecha} en ${(lotesProg ?? []).find(l => l.id === a.lote_id)?.nombre ?? 'el galpón'}`, href: '/calendario' })
      }
    }

    // CB-154: el alimento sin precio avisa al Administrador y al Dueño hasta que se complete
    if (especies.includes('aves_ponedoras') && permisos(rol, secCategoria).configurarFinca) {
      for (const a of await cargarAlimentosSinPrecio(supabase, fincaActual.id)) {
        notifs.push({
          tipo: 'precio',
          mensaje: `Completar el precio de ${a.nombre} (${quienYCuando(a)})${a.entradasSinCosto ? `; ${a.entradasSinCosto} entrada${a.entradasSinCosto === 1 ? '' : 's'} sin costo` : ''}`,
          href: `/alimento?precio=${a.id}`,
        })
      }
    }

    if (especies.includes('aves_ponedoras')) {
      const { data: lotes } = await supabase.from('lotes_aves').select('id, nombre, estado, fecha_inicio_postura, fecha_salida_programada, proposito, referencia_id, fecha_nacimiento, consumo_activo_kg').eq('finca_id', fincaActual.id).in('estado', ['activo', 'preparacion'])

      // CB-64: el consumo que está por vencer o ya venció, para quien puede cambiarlo.
      // A los de antes, sin fecha, se les pide ponerla (no bloquean).
      if (permisos(rol, secCategoria).manejarLotes && (lotes ?? []).length > 0) {
        const { data: definidos } = await supabase.from('produccion_diaria_aves').select('lote_id, fecha, alimento_kg, consumo_hasta')
          .in('lote_id', (lotes ?? []).map(l => l.id)).not('consumo_hasta', 'is', null).gt('alimento_kg', 0).order('fecha', { ascending: false })
        const hoyTxt = aFechaLocal(hoy)
        for (const l of lotes ?? []) {
          const hasta = consumoDefinido(((definidos ?? []) as (FilaConsumo & { lote_id: string })[]).filter(d => d.lote_id === l.id), hoyTxt)?.consumo_hasta
          const href = `/aves-ponedoras?lote=${l.id}&pestana=alimento`
          if (!hasta) {
            if (Number(l.consumo_activo_kg ?? 0) > 0) notifs.push({ tipo: 'consumo', mensaje: `Ponle fecha "Rige hasta" al consumo de "${l.nombre}"`, href })
          } else if (hasta < hoyTxt) {
            notifs.push({ tipo: 'consumo', mensaje: `El consumo de "${l.nombre}" venció el ${diaMes(hasta)}: define el nuevo para registrar el día`, href })
          } else if (hasta <= sumarDias(hoyTxt, DIAS_AVISO_CONSUMO)) {
            notifs.push({ tipo: 'consumo', mensaje: `El consumo de "${l.nombre}" rige hasta el ${diaMes(hasta)}${hasta === hoyTxt ? ' (hoy)' : ''}: define el nuevo`, href })
          }
        }
      }

      // Las fases de alimentación de las referencias de los lotes en levante
      const refsLevante = [...new Set((lotes ?? []).filter(l => l.referencia_id && l.fecha_nacimiento).map(l => l.referencia_id as string))]
      const { data: fasesRefs } = refsLevante.length
        ? await supabase.from('fases_alimento').select('*').in('linea_id', refsLevante)
        : { data: [] as FaseAlimento[] }

      for (const lote of lotes ?? []) {
        // Cambio de alimento por edad en la próxima semana
        if (lote.referencia_id && lote.fecha_nacimiento) {
          // En postura solo avisa si la guía cambia por edad (Lohmann); por % de postura no hay fecha
          const sug = faseSugerida((fasesRefs ?? []).filter(f => f.linea_id === lote.referencia_id), {
            vida: semanaDeVida(lote.fecha_nacimiento, aFechaLocal(hoy)),
            enPostura: lote.estado === 'activo', fechaNacimiento: lote.fecha_nacimiento, posturas: [], pesoG: null,
          })
          if (sug?.siguiente && sug.cambioDesde) {
            const dias = Math.round((new Date(sug.cambioDesde + 'T00:00:00').getTime() - new Date(aFechaLocal(hoy) + 'T00:00:00').getTime()) / 86_400_000)
            if (dias >= 0 && dias <= 7) {
              notifs.push({
                tipo: 'stock',
                mensaje: `"${lote.nombre}" pasa a ${faseEnEspanol(sug.siguiente.nombre)} ${dias === 0 ? 'hoy' : `en ${dias} día${dias === 1 ? '' : 's'}`}: revisa que haya ese alimento`,
                href: `/aves-ponedoras?lote=${lote.id}`,
              })
            }
          }
        }

        const [{ data: horarios }, { data: hoyProd }] = await Promise.all([
          supabase.from('horarios_recoleccion_aves').select('hora, descripcion').eq('lote_id', lote.id).eq('activo', true),
          supabase.from('produccion_diaria_aves').select('id').eq('lote_id', lote.id).eq('fecha', aFechaLocal(hoy)).maybeSingle(),
        ])
        if (!hoyProd && horarios && horarios.length > 0) {
          const horaActual = hoy.toTimeString().slice(0, 5)
          const vencidos = horarios.filter(h => h.hora <= horaActual)
          if (vencidos.length > 0) {
            notifs.push({ tipo: 'recoleccion', mensaje: `Recolección pendiente hoy en "${lote.nombre}" (sin registro de producción)`, href: '/aves-ponedoras' })
          }
        }

        // La salida que se programó (venta de pollas, de gallinas o descarte)
        if (lote.fecha_salida_programada) {
          const diasSalida = Math.round((new Date(lote.fecha_salida_programada + 'T00:00:00').getTime() - new Date(aFechaLocal(hoy) + 'T00:00:00').getTime()) / (24 * 60 * 60 * 1000))
          if (diasSalida >= 0 && diasSalida <= 7) {
            notifs.push({
              tipo: 'postura',
              mensaje: `La salida de "${lote.nombre}" está programada ${diasSalida === 0 ? 'para hoy' : `en ${diasSalida} día${diasSalida === 1 ? '' : 's'}`}`,
              href: `/aves-ponedoras?lote=${lote.id}`,
            })
          } else if (diasSalida < 0) {
            notifs.push({
              tipo: 'postura',
              mensaje: `Ya pasó la salida programada de "${lote.nombre}": si las aves salieron, ciérralo desde Configurar galpón`,
              href: `/aves-ponedoras?lote=${lote.id}`,
            })
          }
        }

        // Las pollas que se venden antes de poner no tienen postura que esperar
        if (lote.estado === 'preparacion' && lote.fecha_inicio_postura && lote.proposito !== 'venta_levante') {
          const fechaPostura = new Date(lote.fecha_inicio_postura + 'T00:00:00')
          const diasFaltan = Math.round((fechaPostura.getTime() - hoy.getTime()) / (24 * 60 * 60 * 1000))
          if (diasFaltan >= 0 && diasFaltan <= 14) {
            const semanas = Math.ceil(diasFaltan / 7)
            notifs.push({
              tipo: 'postura',
              mensaje: `La postura de "${lote.nombre}" inicia en ${semanas === 0 ? 'menos de 1 semana' : `${semanas} semana${semanas === 1 ? '' : 's'}`}`,
              href: '/aves-ponedoras',
            })
          } else if (diasFaltan < 0) {
            // Ya pasó la fecha tentativa y el galpón sigue sin arrancar la postura
            const atraso = Math.abs(diasFaltan)
            notifs.push({
              tipo: 'postura',
              mensaje: `La postura de "${lote.nombre}" va atrasada ${atraso >= 7 ? `${Math.floor(atraso / 7)} semana${Math.floor(atraso / 7) === 1 ? '' : 's'}` : `${atraso} día${atraso === 1 ? '' : 's'}`}`,
              href: `/aves-ponedoras?lote=${lote.id}`,
            })
          }
        }
      }

      const hace7dias = new Date(hoy); hace7dias.setDate(hoy.getDate() - 7)
      const desdeStr = aFechaLocal(hace7dias)
      const [{ data: prodSemana }, { data: ventasSemana }] = await Promise.all([
        supabase.from('produccion_diaria_aves').select('huevos_totales').eq('finca_id', fincaActual.id).gte('fecha', desdeStr),
        supabase.from('ventas_huevos_aves').select('cantidad_c, cantidad_b, cantidad_a, cantidad_aa, cantidad_aaa, cantidad_jumbo').eq('finca_id', fincaActual.id).gte('fecha', desdeStr),
      ])
      const totalProducido = (prodSemana ?? []).reduce((s, r) => s + r.huevos_totales, 0)
      const totalVendido = (ventasSemana ?? []).reduce((s, v) => s + v.cantidad_c + v.cantidad_b + v.cantidad_a + v.cantidad_aa + v.cantidad_aaa + v.cantidad_jumbo, 0)
      const sinVender = totalProducido - totalVendido
      if (totalProducido > 0 && sinVender > totalProducido * 0.3) {
        notifs.push({
          tipo: 'ventas',
          mensaje: `${sinVender.toLocaleString('es-CO')} huevos producidos sin vender en los últimos 7 días`,
          href: '/ventas',
        })
      }
    }

    // A cada quien solo le llegan los avisos de las pantallas que ve (CB-12). El
    // recolector, además, solo los de su trabajo: tareas, recolección y postura.
    const puede = permisos(rol, secCategoria)
    setNotificaciones(notifs.filter(n => {
      const seccion = seccionDeRuta(n.href.split('?')[0])
      if (seccion && !puede.ve(seccion)) return false
      return !puede.soloProduccion || ['tarea', 'recoleccion', 'postura'].includes(n.tipo)
    }))
  }, [fincaActual, rol, secCategoria])

  // Cada 5 minutos, para que el recordatorio de una labor salga a su hora
  useEffect(() => {
    cargar()
    const cada = setInterval(cargar, 5 * 60_000)
    const soltar = alCambiarLabores(cargar)
    return () => { clearInterval(cada); soltar() }
  }, [cargar])

  if (!fincaActual) return null

  return (
    <div className="relative">
      <button
        onClick={() => { if (!abierto) cargar(); setAbierto(!abierto) }}
        className="relative flex size-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        aria-label="Notificaciones"
      >
        <Ic n="campana" className="size-[18px]" />
        {notificaciones.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-semibold">
            {notificaciones.length > 9 ? '9+' : notificaciones.length}
          </span>
        )}
      </button>

      {abierto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAbierto(false)} />
          <div className="fixed inset-x-3 top-16 md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-2 md:w-80 bg-white border border-gray-200 rounded-xl shadow-[0_16px_40px_-20px_rgb(27_26_23/30%)] z-50 animate-in fade-in-0 slide-in-from-top-1 duration-200 max-h-96 overflow-y-auto">
            <div className="p-3 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Notificaciones</p>
              <Badge variant="secondary">{notificaciones.length}</Badge>
            </div>
            {notificaciones.length === 0 ? (
              <p className="p-4 text-sm text-gray-400 text-center">Sin notificaciones pendientes</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {notificaciones.map((n, i) => (
                  <Link
                    key={i}
                    href={n.href}
                    onClick={e => {
                      setAbierto(false)
                      // Ya en Mis tareas, el enlace solo cambiaría la dirección: se recarga para ir a la tarea
                      if (n.href.startsWith('/operarios?') && window.location.pathname === '/operarios') { e.preventDefault(); window.location.assign(n.href) }
                    }}
                    className="block p-3 text-sm hover:bg-gray-50 text-gray-700"
                  >
                    <span className="mr-1.5">{n.tipo === 'stock' ? '' : n.tipo === 'equipo' ? '' : n.tipo === 'postura' ? '' : n.tipo === 'ventas' ? '' : ''}</span>
                    {n.mensaje}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
