'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { dbGenerico } from '@/lib/especiesConfig'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Ic } from '@/components/ui/icon'
import { CATEGORIAS_FASE, nombreEtapa, cargarFases, type CategoriaFase, type FaseAlimento } from '@/lib/programaAlimento'
import { Info } from '@/components/ui/info'

interface Props {
  lineaId: string
  /** Solo las copias de la finca se pueden ajustar */
  editable: boolean
  /** Se guardaron las fases (para que quien las muestra las vuelva a leer) */
  onGuardadas?: () => void
  /** CB-120: la fase que hoy le toca al galpón (para marcarla en la tabla) */
  faseHoyId?: string | null
  /** CB-120: lo que la guía dice que come el ave en esa fase (g por ave al día), si se conoce */
  consumoDeFase?: (f: FaseAlimento) => string | null
}

interface Borrador {
  id?: string
  nombre: string
  categoria: CategoriaFase
  desde: string
  hasta: string
  peso: string
  posturaMin: string
  bajoPico: string
  gramos: string
  notas: string
}

/** La opción «Otra» del tipo: la etapa la escribe la finca */
const OTRA = '__otra'

const texto = (v: number | null) => (v == null ? '' : String(Number(v)))

function aBorrador(f: FaseAlimento): Borrador {
  return {
    id: f.id, nombre: f.nombre, categoria: f.categoria,
    desde: texto(f.desde_semana), hasta: texto(f.hasta_semana), peso: texto(f.peso_cambio_g),
    posturaMin: texto(f.postura_min), bajoPico: texto(f.bajo_pico), gramos: texto(f.consumo_g), notas: f.notas ?? '',
  }
}

/** CB-120: las semanas de la fase, en palabras: «1 a 8», «Semana 18», «Desde la semana 40» */
export function semanasDeFase(f: Pick<FaseAlimento, 'desde_semana' | 'hasta_semana'>) {
  const d = f.desde_semana, h = f.hasta_semana
  if (d == null && h == null) return '—'
  if (d != null && (h == null || h === d)) return h === d ? `Semana ${d}` : `Desde la semana ${d}`
  if (d == null) return `Hasta la semana ${h}`
  return `${d} a ${h}`
}

/** CB-120: lo que hace pasar a la fase siguiente, además de la edad (peso o postura) */
export function cambiaPorDeFase(f: FaseAlimento) {
  if (f.categoria !== 'postura') return f.peso_cambio_g != null ? `${Number(f.peso_cambio_g).toLocaleString('es-CO')} g` : '—'
  if (f.bajo_pico != null) return `Cae ${Number(f.bajo_pico).toLocaleString('es-CO')} puntos bajo el pico`
  if (f.postura_min != null) return Number(f.postura_min) > 0 ? `Postura desde ${Number(f.postura_min).toLocaleString('es-CO')} %` : 'Postura más baja'
  return '—'
}

/** CB-120: las fases del mismo tipo de edad que se pisan (para avisar al ajustar) */
function seCruzaCon(b: Borrador, i: number, todas: Borrador[]) {
  const d = Number(b.desde), h = b.hasta.trim() === '' ? 120 : Number(b.hasta)
  if (b.desde.trim() === '' || !Number.isFinite(d) || !Number.isFinite(h)) return null
  const j = todas.findIndex((o, k) => {
    if (k === i || (o.categoria === 'postura') !== (b.categoria === 'postura') || o.desde.trim() === '') return false
    const od = Number(o.desde), oh = o.hasta.trim() === '' ? 120 : Number(o.hasta)
    return Number.isFinite(od) && Number.isFinite(oh) && d <= oh && od <= h
  })
  return j >= 0 ? (todas[j].nombre.trim() || `la fase ${j + 1}`) : null
}

/**
 * Las fases de alimentación de una referencia: qué alimento le toca al lote por
 * edad (levante) o por su postura (producción). Las copias de la finca se ajustan.
 */
export default function FasesAlimentoReferencia({ lineaId, editable, onGuardadas, faseHoyId, consumoDeFase }: Props) {
  const supabase = createClient()
  const [fases, setFases] = useState<{ id: string; lista: FaseAlimento[] } | null>(null)
  const [borrador, setBorrador] = useState<Borrador[] | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [quitando, setQuitando] = useState<number | null>(null)

  useEffect(() => {
    let vigente = true
    cargarFases(supabase, lineaId).then(lista => { if (vigente) setFases({ id: lineaId, lista }) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineaId])

  const lista = fases?.id === lineaId ? fases.lista : null

  function cambiar(i: number, campo: keyof Borrador, valor: string) {
    setBorrador(prev => prev && prev.map((b, j) => (j === i ? { ...b, [campo]: valor } : b)))
  }

  async function guardar() {
    if (!borrador) return
    const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')))
    const filas = []
    for (const [i, b] of borrador.entries()) {
      // Una etapa escrita a mano que ya existe en el sistema se guarda como la del sistema
      const escrita = b.categoria === OTRA ? '' : b.categoria.trim()
      const etapa = CATEGORIAS_FASE.find(c => c.t.toLowerCase() === escrita.toLowerCase())?.v ?? escrita
      if (!etapa) { toast.error(`Fase ${i + 1}: escribe el nombre de la etapa`); return }
      const fila = {
        linea_id: lineaId, orden: i + 1, nombre: b.nombre.trim() || nombreEtapa(etapa), categoria: etapa, consumo_g: num(b.gramos),
        desde_semana: num(b.desde), hasta_semana: num(b.hasta), peso_cambio_g: num(b.peso),
        postura_min: num(b.posturaMin), bajo_pico: num(b.bajoPico), notas: b.notas.trim() || null,
      }
      if (!fila.nombre) { toast.error(`Fase ${i + 1}: ponle un nombre`); return }
      if (Object.values(fila).some(v => typeof v === 'number' && (!Number.isFinite(v) || v < 0))) { toast.error(`${fila.nombre}: hay un número no válido`); return }
      if (fila.categoria !== 'postura') {
        if ([fila.desde_semana, fila.hasta_semana].some(s => s != null && (!Number.isInteger(s) || s < 1 || s > 120))) {
          toast.error(`${fila.nombre}: las semanas son números enteros de 1 a 120`); return
        }
        if (fila.desde_semana == null) { toast.error(`${fila.nombre}: indica desde qué semana va`); return }
        if (fila.hasta_semana != null && fila.hasta_semana < fila.desde_semana) { toast.error(`${fila.nombre}: la semana final es menor que la inicial`); return }
        fila.postura_min = null; fila.bajo_pico = null
      } else {
        if (fila.postura_min == null && fila.bajo_pico == null && fila.desde_semana == null) {
          toast.error(`${fila.nombre}: indica desde qué semana va, la postura mínima o los puntos bajo el pico`); return
        }
        if ([fila.desde_semana, fila.hasta_semana].some(s => s != null && (!Number.isInteger(s) || s < 1 || s > 120))) {
          toast.error(`${fila.nombre}: las semanas son números enteros de 1 a 120`); return
        }
        if (fila.desde_semana != null && fila.hasta_semana != null && fila.hasta_semana < fila.desde_semana) {
          toast.error(`${fila.nombre}: la semana final es menor que la inicial`); return
        }
        if (fila.postura_min != null && fila.postura_min > 100) { toast.error(`${fila.nombre}: la postura no pasa de 100 %`); return }
        // En postura las semanas sí sirven (fases por edad); el peso de cambio no
        fila.peso_cambio_g = null
      }
      filas.push(fila)
    }
    setGuardando(true)
    // Se reemplazan todas de una vez (el orden cambia al quitar o agregar); si falla, no queda a medias
    const { error } = await dbGenerico(supabase).rpc('guardar_fases_alimento', { p_linea: lineaId, p_fases: filas })
    const nuevas = await cargarFases(supabase, lineaId)
    setGuardando(false)
    setFases({ id: lineaId, lista: nuevas })
    if (error) { toast.error('No se pudieron guardar las fases'); return }
    setBorrador(null)
    toast.success('Fases de alimentación guardadas')
    onGuardadas?.()
  }

  if (lista == null) return null
  // Los gramos de la fase mandan; si no tiene, lo que diga la guía
  const gramosDe = (f: FaseAlimento) => (f.consumo_g != null ? `${Number(f.consumo_g).toLocaleString('es-CO')} g` : consumoDeFase?.(f) ?? null)
  const conConsumo = lista.some(f => gramosDe(f) != null)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-700"><Ic n="alimento" /> Fases de alimentación</p>
        {editable && !borrador && (
          <Button type="button" variant="outline" size="sm" onClick={() => setBorrador(lista.map(aBorrador))}>
            <Ic n="editar" /> Ajustar fases
          </Button>
        )}
      </div>

      {!borrador ? (
        lista.length === 0 ? (
          <p className="text-xs text-gray-400">
            Esta referencia no trae fases de alimentación.{editable ? ' Agrégalas con "Ajustar fases".' : ' Haz una copia para agregarlas.'}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-medium">Fase</th>
                    <th className="px-2 py-1.5 text-left font-medium">Tipo</th>
                    <th className="px-2 py-1.5 text-left font-medium">Semanas</th>
                    <th className="px-2 py-1.5 text-left font-medium">Cambia por</th>
                    {conConsumo && <th className="px-2 py-1.5 text-left font-medium">Gramos por ave al día</th>}
                    <th className="px-2 py-1.5 text-left font-medium">Nota</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((f, k) => {
                    const hoy = f.id === faseHoyId
                    const sigue = faseHoyId != null && lista[k - 1]?.id === faseHoyId
                    return (
                      <tr key={f.id} className={`border-t border-gray-100 ${hoy ? 'bg-green-50' : ''}`}>
                        <td className="px-2 py-1.5 font-medium text-gray-800">
                          {f.nombre}
                          {hoy && <span className="ml-1.5 rounded-full bg-green-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Hoy</span>}
                          {sigue && <span className="ml-1.5 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">Sigue</span>}
                        </td>
                        <td className="px-2 py-1.5 text-gray-600">{nombreEtapa(f.categoria)}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap text-gray-600">{semanasDeFase(f)}</td>
                        <td className="px-2 py-1.5 text-gray-600">{cambiaPorDeFase(f)}</td>
                        {conConsumo && <td className="px-2 py-1.5 whitespace-nowrap text-gray-600">{gramosDe(f) ?? '—'}</td>}
                        <td className="px-2 py-1.5 whitespace-pre-line text-gray-500">{f.notas}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {faseHoyId && <p className="text-xs text-gray-400">«Hoy» es la fase que le toca al galpón por la edad de sus aves; «Sigue» es la que viene después.</p>}
          </>
        )
      ) : (
        <div className="space-y-3">
          {borrador.map((b, i) => {
            const esPostura = b.categoria === 'postura'
            const cruce = seCruzaCon(b, i, borrador)
            return (
              <div key={b.id ?? `nueva-${i}`} className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-gray-500">Fase {i + 1}</p>
                  <button
                    type="button"
                    title="Quitar esta fase"
                    onClick={() => {
                      if (quitando !== i) { setQuitando(i); return }
                      setQuitando(null)
                      setBorrador(prev => prev && prev.filter((_, j) => j !== i))
                    }}
                    onBlur={() => setQuitando(null)}
                    className={`rounded-md p-1.5 text-xs ${quitando === i ? 'bg-red-600 px-2 font-medium text-white' : 'text-gray-400 hover:bg-red-50 hover:text-red-600'}`}
                  >
                    {quitando === i ? '¿Quitar fase?' : <Ic n="borrar" className="size-4" />}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Campo className="col-span-2" etiqueta="Nombre de la fase">
                    <Input className="h-9 text-sm" value={b.nombre} onChange={e => cambiar(i, 'nombre', e.target.value)} />
                  </Campo>
                  <Campo className="col-span-2" etiqueta="Tipo">
                    <select
                      className="h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-sm"
                      value={CATEGORIAS_FASE.some(c => c.v === b.categoria) ? b.categoria : OTRA}
                      onChange={e => cambiar(i, 'categoria', e.target.value)}
                    >
                      {CATEGORIAS_FASE.map(c => <option key={c.v} value={c.v}>{c.t}</option>)}
                      <option value={OTRA}>Otra (escribirla)</option>
                    </select>
                    {!CATEGORIAS_FASE.some(c => c.v === b.categoria) && (
                      <Input className="mt-1 h-9 text-sm" placeholder="Nombre de la etapa" maxLength={40}
                        value={b.categoria === OTRA ? '' : b.categoria} onChange={e => cambiar(i, 'categoria', e.target.value || OTRA)} />
                    )}
                  </Campo>
                  <Campo etiqueta="Desde la semana" ayuda={esPostura ? 'Solo si la fase va por la edad del ave.' : 'Semana de vida en que empieza.'}>
                    <Input className="h-9 text-sm" inputMode="numeric" value={b.desde} onChange={e => cambiar(i, 'desde', e.target.value)} />
                  </Campo>
                  <Campo etiqueta="Hasta la semana" ayuda={esPostura ? 'Solo si la fase va por la edad del ave.' : 'Semana de vida en que termina.'}>
                    <Input className="h-9 text-sm" inputMode="numeric" value={b.hasta} onChange={e => cambiar(i, 'hasta', e.target.value)} />
                  </Campo>
                  <Campo className="col-span-2" etiqueta="Gramos por ave al día" ayuda="Lo que debe comer cada ave en esta fase. Si lo dejas vacío, se usa la guía.">
                    <Input className="h-9 text-sm" inputMode="decimal" value={b.gramos} onChange={e => cambiar(i, 'gramos', e.target.value)} />
                  </Campo>
                  {!esPostura ? (
                    <Campo className="col-span-2" etiqueta="Peso de cambio (g)" ayuda="Si el ave llega a este peso, pasa a la fase siguiente aunque no haya llegado la semana.">
                      <Input className="h-9 text-sm" inputMode="decimal" value={b.peso} onChange={e => cambiar(i, 'peso', e.target.value)} />
                    </Campo>
                  ) : (
                    <>
                      <Campo className="col-span-2" etiqueta="Postura mínima (%)" ayuda="La fase sirve mientras la postura del lote no baje de este porcentaje.">
                        <Input className="h-9 text-sm" inputMode="decimal" value={b.posturaMin} onChange={e => cambiar(i, 'posturaMin', e.target.value)} />
                      </Campo>
                      <Campo className="col-span-2" etiqueta="Puntos bajo el pico" ayuda="Para la fase de pico: dura hasta que la postura cae estos puntos por debajo de su mejor semana.">
                        <Input className="h-9 text-sm" inputMode="decimal" value={b.bajoPico} onChange={e => cambiar(i, 'bajoPico', e.target.value)} />
                      </Campo>
                    </>
                  )}
                </div>
                {cruce && (
                  <p className="rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                    <Ic n="aviso" /> Las semanas de esta fase se cruzan con «{cruce}». Revisa que no se pisen.
                  </p>
                )}
                <Campo etiqueta="Nota">
                  <Textarea className="min-h-16 text-sm" rows={3} value={b.notas} onChange={e => cambiar(i, 'notas', e.target.value)} />
                </Campo>
              </div>
            )
          })}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              type="button" variant="outline" size="sm"
              onClick={() => setBorrador(prev => [...(prev ?? []), { nombre: '', categoria: 'postura', desde: '', hasta: '', peso: '', posturaMin: '', bajoPico: '', gramos: '', notas: '' }])}
            >
              <Ic n="mas" /> Agregar fase
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setBorrador(null)}>Descartar</Button>
              <Button type="button" size="sm" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando...' : 'Guardar fases'}</Button>
            </div>
          </div>
          <p className="text-xs text-gray-500">Cómo se cambia de fase <Info className="ml-1">Levante: por semanas de vida (y el peso con que se pasa a la siguiente). Producción: por semanas de vida (como Lohmann) o por la postura del lote (como Hy-Line: la fase de pico va hasta que la postura cae los puntos indicados bajo el pico; las demás, mientras la postura no baje de su mínimo). Van en orden.</Info></p>
        </div>
      )}
    </div>
  )
}

/** Una casilla con su nombre siempre visible y, si hace falta, un texto de ayuda debajo */
function Campo({ etiqueta, ayuda, className = '', children }: { etiqueta: string; ayuda?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-xs font-medium text-gray-700">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-[11px] leading-snug text-gray-400">{ayuda}</span>}
    </label>
  )
}
