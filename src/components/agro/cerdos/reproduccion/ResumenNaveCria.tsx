'use client'

import { cn } from '@/lib/utils'
import { Ic } from '@/components/ui/icon'
import { diaDeGestacion, diasDesde } from '@/lib/cerdos'
import { hoyLocal } from '@/lib/fechas'
import { sumarDias } from '@/lib/cierreSemanal'
import type { ConfigCerdos } from '@/lib/configCerdos'
import type { ResultadoEstado } from '@/lib/estadoCerda'
import type { NaveRef } from '@/lib/instalaciones'
import type { Database } from '@/types/database'

type Reproductora = Database['public']['Tables']['reproductoras_cerdos']['Row']
type Servicio = Database['public']['Tables']['servicios_cerdos']['Row']
type Parto = Database['public']['Tables']['partos_cerdos']['Row']
type Lechon = Database['public']['Tables']['lechones_cerdos']['Row']

const fechaCorta = (f: string) => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const diasEntre = (desde: string, hasta: string) => Math.round((new Date(hasta + 'T00:00:00').getTime() - new Date(desde + 'T00:00:00').getTime()) / 86_400_000)
const cuando = (n: number) => n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 0 ? `hace ${-n} día${n === -1 ? '' : 's'}` : `en ${n} días`

/**
 * Lo que pasa con las cerdas de una nave de cría, de un vistazo (José, 23 nov
 * 2026). En gestación: las vacías y cuándo se espera su celo, y cómo va la
 * gestación de cada una (con el paso a parideras). En parideras: las que esperan
 * parto y las lactancias hasta el destete programado.
 */
export default function ResumenNaveCria({ nave, hembras, estados, servicios, camadas, lechones, cfg, hayParideras, onTrasladar, onParir, onDestetar, onVerCerda }: {
  nave: NaveRef
  hembras: Reproductora[]
  estados: Map<string, ResultadoEstado>
  /** Servicios abiertos (pendientes o confirmados) */
  servicios: Servicio[]
  /** Camadas todavía sin destetar */
  camadas: Parto[]
  lechones: Lechon[]
  cfg: ConfigCerdos
  /** La granja tiene nave de parideras: las gestantes pasan allá antes del parto */
  hayParideras: boolean
  onTrasladar: (cerda: Reproductora, motivo: 'parto' | 'destete' | 'otro') => void
  /** Registrar el parto de este servicio (en la nave donde se pare) */
  onParir: (servicio: Servicio) => void
  onDestetar: (parto: Parto) => void
  onVerCerda: (cerda: Reproductora) => void
}) {
  const hoy = hoyLocal()
  const r = cfg.reproduccion
  const activas = hembras.filter(h => h.estado !== 'descartada')
  const servicioDe = (id: string) => servicios.find(s => s.reproductora_id === id) ?? null
  const camadaDe = (id: string) => camadas.find(p => p.reproductora_id === id) ?? null

  // Vacías: destetadas, repetidoras, abortaron, en recuperación o primerizas sin servir
  const ESPERAN_CELO = ['vacia', 'repetidora', 'aborto', 'en_recuperacion']
  const vacias = activas.filter(h => ESPERAN_CELO.includes(h.estado) && !servicioDe(h.id) && !camadaDe(h.id)).map(h => {
    const est = estados.get(h.id)
    const desde = est?.desde ?? null
    // Tras el destete el celo llega entre los días del destete al servicio; si repitió, al ciclo estral
    const [min, max] = h.estado === 'repetidora' || h.estado === 'aborto' ? [r.cicloEstral - 2, r.cicloEstral + 2] : [r.desteteServicioMin, r.desteteServicioMax]
    const dias = desde ? diasEntre(desde, hoy) : null
    return { h, desde, dias, min, max, celoDesde: desde ? sumarDias(desde, min) : null, celoHasta: desde ? sumarDias(desde, max) : null }
  }).sort((a, b) => (a.celoDesde ?? '9').localeCompare(b.celoDesde ?? '9'))

  // Gestando: servicio abierto, todavía sin parir
  const gestando = activas.filter(h => servicioDe(h.id) && !camadaDe(h.id)).map(h => {
    const s = servicioDe(h.id)!
    const dia = diaDeGestacion(s.fecha_servicio) ?? 0
    const parto = s.fecha_probable_parto ?? sumarDias(s.fecha_servicio, r.diasGestacion)
    const traslado = sumarDias(parto, -r.trasladoParideras)
    return { h, s, dia, parto, traslado, faltanParto: diasEntre(hoy, parto), faltanTraslado: diasEntre(hoy, traslado) }
  }).sort((a, b) => a.parto.localeCompare(b.parto))

  // Lactando: camada sin destetar, con su destete programado
  const lactando = activas.filter(h => camadaDe(h.id)).map(h => {
    const p = camadaDe(h.id)!
    const dia = diasDesde(p.fecha_parto)
    const destete = sumarDias(p.fecha_parto, r.lactanciaObjetivo)
    const conMadre = lechones.filter(l => l.parto_id === p.id && l.estado === 'lactante').length
    return { h, p, dia, destete, faltan: diasEntre(hoy, destete), conMadre: conMadre || p.nacidos_vivos }
  }).sort((a, b) => a.destete.localeCompare(b.destete))

  const enParideras = nave.uso === 'parideras'
  const enGestacion = nave.uso === 'gestacion'
  const otras = activas.filter(h => !vacias.some(v => v.h.id === h.id) && !gestando.some(g => g.h.id === h.id) && !lactando.some(l => l.h.id === h.id))

  if (activas.length === 0) {
    return <p className="superficie rounded-2xl px-4 py-6 text-center text-sm text-gray-500">{nave.nombre} no tiene cerdas ahora.</p>
  }

  return (
    <div className="space-y-4">
      {/* Cuántas hay en cada momento */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {!enParideras && <Cifra etiqueta="Vacías" valor={vacias.length} nota="esperando celo o servicio" tono="gris" />}
        <Cifra etiqueta={enParideras ? 'Esperan parto' : 'Gestando'} valor={gestando.length} nota={gestando[0] ? `parto más cercano ${fechaCorta(gestando[0].parto)}` : 'sin servicios abiertos'} tono="morado" />
        {(enParideras || !enGestacion) && <Cifra etiqueta="Lactando" valor={lactando.length} nota={lactando[0] ? `próximo destete ${fechaCorta(lactando[0].destete)}` : 'sin camadas'} tono="rosa" />}
        {enGestacion && hayParideras && (
          <Cifra etiqueta="Pasan a parideras" valor={gestando.filter(g => g.faltanTraslado <= 7).length} nota={`en los próximos 7 días · ${r.trasladoParideras} días antes del parto`} tono="ambar" />
        )}
        {enParideras && vacias.length > 0 && <Cifra etiqueta="Ya destetadas" valor={vacias.length} nota="vuelven a gestación" tono="gris" />}
        {otras.length > 0 && <Cifra etiqueta="Otras" valor={otras.length} nota="cuarentena, servidas sin confirmar…" tono="gris" />}
      </div>

      {/* Vacías y su celo */}
      {!enParideras && vacias.length > 0 && (
        <Bloque titulo="Vacías y su celo" icono="repetir" nota={`Después del destete el celo llega entre ${r.desteteServicioMin} y ${r.desteteServicioMax} días; si repitió, a los ${r.cicloEstral}.`}>
          {vacias.map(v => {
            const enCelo = v.dias != null && v.dias >= v.min && v.dias <= v.max
            const pasada = v.dias != null && v.dias > v.max
            return (
              <Fila key={v.h.id} cerda={v.h} onVer={onVerCerda}
                estado={v.dias == null ? 'Sin fecha de destete' : enCelo ? 'En días de celo: revisar y servir' : pasada ? `Pasaron ${v.dias} días sin servicio` : `Celo ${cuando(diasEntre(hoy, v.celoDesde!))}`}
                tono={enCelo ? 'verde' : pasada ? 'rojo' : 'gris'}
                pct={v.dias != null ? Math.min(100, (v.dias / v.max) * 100) : null}
                nota={v.celoDesde ? `Celo esperado ${fechaCorta(v.celoDesde)} – ${fechaCorta(v.celoHasta!)}` : undefined} />
            )
          })}
        </Bloque>
      )}

      {/* Gestación o espera del parto */}
      {gestando.length > 0 && (
        <Bloque titulo={enParideras ? 'Esperan parto' : 'Gestación'} icono="tetero" nota={`${r.diasGestacion} días de gestación.${hayParideras && !enParideras ? ` Pasan a parideras ${r.trasladoParideras} días antes del parto (Parámetros).` : ''}`}>
          {gestando.map(g => {
            const tocaTraslado = !enParideras && hayParideras && g.faltanTraslado <= 2
            return (
              <Fila key={g.h.id} cerda={g.h} onVer={onVerCerda}
                estado={g.faltanParto < 0 ? `El parto era ${cuando(g.faltanParto)}` : `Día ${g.dia} de ${r.diasGestacion} · parto ${cuando(g.faltanParto)}`}
                tono={g.faltanParto < 0 ? 'rojo' : g.faltanParto <= r.avisoParto ? 'ambar' : 'morado'}
                pct={Math.min(100, (g.dia / r.diasGestacion) * 100)}
                nota={`Parto ${fechaCorta(g.parto)}${!enParideras && hayParideras ? ` · a parideras ${fechaCorta(g.traslado)}` : ''}${g.s.prenez_confirmada ? '' : ' · preñez sin confirmar'}`}
                accion={tocaTraslado ? { texto: 'Pasar a parideras', onClick: () => onTrasladar(g.h, 'parto') }
                  : (enParideras || !hayParideras) && g.faltanParto <= r.avisoParto ? { texto: 'Registrar parto', onClick: () => onParir(g.s) } : undefined} />
            )
          })}
        </Bloque>
      )}

      {/* En parideras: las que ya destetaron y siguen aquí deben volver a gestación */}
      {enParideras && vacias.length > 0 && (
        <Bloque titulo="Ya destetadas" icono="repetir" nota="Después del destete la cerda vuelve a gestación para su próximo celo y servicio.">
          {vacias.map(v => (
            <Fila key={v.h.id} cerda={v.h} onVer={onVerCerda}
              estado={v.dias != null ? `Sin camada hace ${v.dias} día${v.dias === 1 ? '' : 's'}` : 'Sin camada'}
              tono="gris" pct={null}
              accion={{ texto: 'Volver a gestación', onClick: () => onTrasladar(v.h, 'destete') }} />
          ))}
        </Bloque>
      )}

      {/* Lactancia hasta el destete programado */}
      {lactando.length > 0 && (
        <Bloque titulo="Lactancia" icono="brote" nota={`Destete programado a los ${r.lactanciaObjetivo} días (entre ${r.lactanciaMin} y ${r.lactanciaMax}, en Parámetros).`}>
          {lactando.map(l => (
            <Fila key={l.h.id} cerda={l.h} onVer={onVerCerda}
              estado={l.dia > r.lactanciaMax ? `Día ${l.dia}: destete atrasado` : `Día ${l.dia} de lactancia · destete ${cuando(l.faltan)}`}
              tono={l.dia > r.lactanciaMax ? 'rojo' : l.dia >= r.lactanciaMin ? 'verde' : 'rosa'}
              pct={Math.min(100, (l.dia / r.lactanciaObjetivo) * 100)}
              nota={`${l.conMadre} lechones con la madre · destete ${fechaCorta(l.destete)}`}
              accion={l.dia >= r.lactanciaMin ? { texto: 'Destetar', onClick: () => onDestetar(l.p) } : undefined} />
          ))}
        </Bloque>
      )}
    </div>
  )
}

const TONO_CIFRA = { gris: 'bg-gray-50 text-gray-800', morado: 'bg-purple-50 text-purple-900', rosa: 'bg-pink-50 text-pink-900', ambar: 'bg-amber-50 text-amber-900' }

function Cifra({ etiqueta, valor, nota, tono }: { etiqueta: string; valor: number; nota: string; tono: keyof typeof TONO_CIFRA }) {
  return (
    <div className={cn('rounded-xl px-3 py-2.5', TONO_CIFRA[tono])}>
      <p className="text-[0.6875rem] font-medium opacity-80">{etiqueta}</p>
      <p className="text-xl font-semibold leading-tight">{valor}</p>
      <p className="text-[0.6875rem] opacity-70">{nota}</p>
    </div>
  )
}

function Bloque({ titulo, icono, nota, children }: { titulo: string; icono: 'repetir' | 'tetero' | 'brote'; nota: string; children: React.ReactNode }) {
  return (
    <div className="superficie rounded-2xl p-3 sm:p-4">
      <p className="text-sm font-semibold text-gray-800"><Ic n={icono} /> {titulo}</p>
      <p className="mb-2 text-xs text-gray-400">{nota}</p>
      <div className="divide-y divide-gray-100">{children}</div>
    </div>
  )
}

const TONO_BARRA = { verde: 'bg-green-600', rojo: 'bg-red-500', gris: 'bg-gray-400', ambar: 'bg-amber-500', morado: 'bg-purple-500', rosa: 'bg-pink-500' }
const TONO_TEXTO = { verde: 'text-green-800', rojo: 'text-red-700', gris: 'text-gray-600', ambar: 'text-amber-800', morado: 'text-purple-800', rosa: 'text-pink-800' }

function Fila({ cerda, estado, tono, pct, nota, accion, onVer }: {
  cerda: Reproductora
  estado: string
  tono: keyof typeof TONO_BARRA
  pct: number | null
  nota?: string
  accion?: { texto: string; onClick: () => void }
  onVer: (c: Reproductora) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <button type="button" onClick={() => onVer(cerda)} className="w-20 shrink-0 text-left text-sm font-semibold text-pink-700 hover:underline">
        {cerda.codigo}
        {cerda.puesto != null && <span className="block text-[0.6875rem] font-normal text-gray-400">puesto {cerda.puesto}</span>}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn('text-xs font-medium', TONO_TEXTO[tono])}>{estado}</p>
        {pct != null && (
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div className={cn('h-full rounded-full', TONO_BARRA[tono])} style={{ width: `${Math.max(3, pct)}%` }} />
          </div>
        )}
        {nota && <p className="mt-0.5 text-[0.6875rem] text-gray-400">{nota}</p>}
      </div>
      {accion && (
        <button type="button" onClick={accion.onClick}
          className="shrink-0 rounded-full bg-green-700 px-3 py-1 text-xs font-medium text-white hover:bg-green-700">
          {accion.texto}
        </button>
      )}
    </div>
  )
}
