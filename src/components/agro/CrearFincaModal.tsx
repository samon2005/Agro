'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { ESPECIES_FINCA, type EspecieFinca } from '@/lib/especies'
import { geocodeMunicipio } from '@/lib/clima'
import { Ic } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { LUGAR, USOS_CORRAL, llevaLugares } from '@/lib/instalaciones'
import { usarCodigoFinca } from '@/lib/codigoFinca'
import { TAMANOS_HUEVO } from '@/lib/huevos'
import { CurrencyInput } from '@/components/ui/currency-input'

const UNIDAD_OTRA = '__otra__'

const DEPARTAMENTOS = [
  'Antioquia','Atlántico','Bogotá D.C.','Bolívar','Boyacá','Caldas','Caquetá',
  'Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca','Guajira','Huila',
  'Magdalena','Meta','Nariño','Norte de Santander','Putumayo','Quindío',
  'Risaralda','Santander','Sucre','Tolima','Valle del Cauca','Vichada',
]

/** Las especies se nombran por lo que son al elegirlas, no por su sección. */
const NOMBRE_ESPECIE: Record<EspecieFinca, string> = {
  aves_ponedoras: 'Aves ponedoras',
  cerdos: 'Cerdos',
  pollo_engorde: 'Pollo de engorde',
}

type Props = {
  open: boolean
  onCreated: () => void
}

interface GalponNuevo { nombre: string; area_m2: string; uso: string }

/**
 * Registro de la finca por pasos: primero la finca y lo que produce, y luego los
 * lugares fijos de cada especie con su medida: los galpones de las aves y las
 * naves de los cerdos (con para qué es cada nave). Después solo se registran los
 * animales que entran a cada uno.
 *
 * Por ahora una finca puede producir más de una especie (decisión del 11 nov
 * 2026, para la prueba de José en Jericó; revisar si se queda).
 */
export default function CrearFincaModal({ open, onCreated }: Props) {
  const [loading, setLoading] = useState(false)
  // 0 = la finca; luego un paso por cada especie que lleva lugares
  const [paso, setPaso] = useState(0)
  const [nombre, setNombre] = useState('')
  const [municipio, setMunicipio] = useState('')
  const [departamento, setDepartamento] = useState('')
  const [areaValor, setAreaValor] = useState('')
  const [especies, setEspecies] = useState<EspecieFinca[]>([])
  const [areaUnidad, setAreaUnidad] = useState('ha')
  const [unidadOtra, setUnidadOtra] = useState('')
  const [unidadesGuardadas, setUnidadesGuardadas] = useState<string[]>([])
  // CB-09: precio de venta por huevo de cada tamaño, opcional (los mismos de Ventas de la finca)
  const [preciosHuevo, setPreciosHuevo] = useState<Record<string, string>>({})
  // Los lugares de cada especie: galpones de las aves, naves de los cerdos
  const [lugares, setLugares] = useState<Partial<Record<EspecieFinca, GalponNuevo[]>>>({})

  useEffect(() => {
    if (!open) return
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase
        .from('unidades_area_personalizadas')
        .select('nombre')
        .eq('propietario_id', user.id)
        .order('nombre')
      setUnidadesGuardadas((data ?? []).map(d => d.nombre))
    })
  }, [open])

  // Las especies que piden registrar sus lugares, en el orden de la lista
  const conLugares = ESPECIES_FINCA.map(e => e.value).filter(e => especies.includes(e) && llevaLugares(e))
  const especie: EspecieFinca | null = paso > 0 ? conLugares[paso - 1] ?? null : null
  const lugar = (especie && LUGAR[especie]) || LUGAR.aves_ponedoras!
  const esCorral = especie === 'cerdos'
  // "las naves", "los galpones"; "las aves", "los cerdos"
  const femenino = lugar.tipo === 'nave'
  const artAnimales = lugar.animales === 'aves' ? 'las' : 'los'
  const galpones = (especie && lugares[especie]) || []
  const ultimoPaso = paso >= conLugares.length

  function setGalpones(cambio: (prev: GalponNuevo[]) => GalponNuevo[]) {
    if (!especie) return
    setLugares(prev => ({ ...prev, [especie]: cambio(prev[especie] ?? []) }))
  }

  function setGalpon(i: number, campo: keyof GalponNuevo, valor: string) {
    setGalpones(prev => prev.map((g, j) => j === i ? { ...g, [campo]: valor } : g))
  }

  function agregarGalpon() {
    setGalpones(prev => [...prev, { nombre: `${lugar.base} ${prev.length + 1}`, area_m2: '', uso: '' }])
  }

  function alternarEspecie(e: EspecieFinca) {
    setEspecies(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e])
  }

  /** Va al paso de la especie n.º i, con un primer lugar de ejemplo si no tiene ninguno. */
  function irA(i: number) {
    const esp = conLugares[i - 1]
    if (esp && !(lugares[esp]?.length)) {
      setLugares(prev => ({ ...prev, [esp]: [{ nombre: `${LUGAR[esp]!.base} 1`, area_m2: '', uso: '' }] }))
    }
    setPaso(i)
  }

  function validarPaso1(): boolean {
    if (!nombre.trim()) { toast.error('Escribe el nombre de la finca'); return false }
    if (especies.length === 0) { toast.error('Elige qué produce la finca'); return false }
    if (areaUnidad === UNIDAD_OTRA && areaValor && !unidadOtra.trim()) {
      toast.error('Escribe el nombre de la unidad de área'); return false
    }
    return true
  }

  function validarGalpones(): boolean {
    if (galpones.length === 0) { toast.error(`Registra al menos ${femenino ? 'una' : 'un'} ${lugar.singular}`); return false }
    const nombres = galpones.map(g => g.nombre.trim().toLowerCase())
    if (nombres.some(n => !n)) { toast.error(`Cada ${lugar.singular} necesita su nombre`); return false }
    if (new Set(nombres).size !== nombres.length) { toast.error(`Hay dos ${lugar.plural} con el mismo nombre`); return false }
    // En cerdos la medida de la nave es opcional (los corrales se miden aparte)
    if (galpones.some(g => esCorral ? g.area_m2 !== '' && Number(g.area_m2) <= 0 : !g.area_m2 || Number(g.area_m2) <= 0)) {
      toast.error(`Escribe la medida de cada ${lugar.singular} en m²`); return false
    }
    if (esCorral && galpones.some(g => !g.uso)) { toast.error('Elige para qué es cada nave'); return false }
    return true
  }

  function siguiente(e: React.FormEvent) {
    e.preventDefault()
    if (!validarPaso1()) return
    if (conLugares.length > 0) { irA(1); return }
    guardar()
  }

  /** Desde el paso de una especie: a la siguiente especie, o guardar si es la última. */
  function continuar() {
    if (!validarGalpones()) return
    if (ultimoPaso) guardar()
    else irA(paso + 1)
  }

  async function guardar() {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); toast.error('Vuelve a iniciar sesión'); return }

    const coords = municipio && departamento ? await geocodeMunicipio(municipio, departamento) : null
    const area = areaValor ? Number(areaValor) : null
    const unidadFinal = areaUnidad === UNIDAD_OTRA ? unidadOtra.trim() : areaUnidad

    // El id se genera aquí: la membresía del dueño la crea la base justo después
    // de insertar, así que no se puede pedir la fila de vuelta en el mismo paso.
    const fincaId = crypto.randomUUID()
    const { error } = await supabase.from('fincas').insert({
      id: fincaId,
      nombre: nombre.trim(),
      municipio: municipio || null,
      departamento: departamento || null,
      area_valor: area,
      area_unidad: area && unidadFinal ? unidadFinal : null,
      tipo_produccion: ESPECIES_FINCA.map(e => e.value).filter(e => especies.includes(e)),
      latitud: coords?.lat ?? null,
      longitud: coords?.lon ?? null,
      propietario_id: user.id,
      ...(especies.includes('aves_ponedoras') ? Object.fromEntries(TAMANOS_HUEVO.map(t =>
        [`precio_huevo_${t.key}`, preciosHuevo[t.key] ? Number(preciosHuevo[t.key]) : null])) : {}),
    })

    if (error) {
      toast.error('Error al crear la finca: ' + error.message)
      setLoading(false)
      return
    }

    const filas = conLugares.flatMap(esp => (lugares[esp] ?? []).map(g => ({
      finca_id: fincaId,
      especie: esp,
      tipo: LUGAR[esp]!.tipo,
      nombre: g.nombre.trim(),
      area_m2: g.area_m2 ? Number(g.area_m2) : null,
      uso: esp === 'cerdos' ? g.uso : null,
      registrado_por: user.id,
    })))
    if (filas.length > 0) {
      const { error: errGalpones } = await supabase.from('instalaciones').insert(filas)
      if (errGalpones) {
        // La finca ya quedó: los lugares se pueden agregar después desde su configuración
        toast.warning('La finca se creó, pero sus galpones o naves no se guardaron. Agrégalos en Datos de la finca.')
      }
    }

    if (area && areaUnidad === UNIDAD_OTRA && unidadFinal) {
      await supabase.from('unidades_area_personalizadas').upsert(
        { propietario_id: user.id, nombre: unidadFinal },
        { onConflict: 'propietario_id,nombre' },
      )
    }

    toast.success('¡Finca creada!')
    setLoading(false)
    onCreated()
  }

  return (
    <Dialog open={open}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-900">
            <Ic n="hoja" /> {paso === 0 ? 'Registra tu finca' : `${lugar.plural.charAt(0).toUpperCase()}${lugar.plural.slice(1)} de la finca`}
          </DialogTitle>
          <p className="text-sm text-gray-500">
            {paso === 0
              ? 'Primero la finca y lo que produce.'
              : `${femenino ? 'Las' : 'Los'} ${lugar.plural} son los lugares fijos de la finca. Después solo registrarás ${artAnimales} ${lugar.animales} que entran a cada ${femenino ? 'una' : 'uno'}.`}
          </p>
          {conLugares.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className={cn('rounded-full px-2 py-0.5', paso === 0 ? 'bg-green-700 text-white' : 'bg-green-100 text-green-800')}>1. Finca</span>
              {conLugares.map((esp, i) => (
                <span key={esp} className="contents">
                  <span className="text-gray-300">→</span>
                  <span className={cn('rounded-full px-2 py-0.5', paso === i + 1 ? 'bg-green-700 text-white' : paso > i + 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500')}>
                    {i + 2}. <span className="capitalize">{LUGAR[esp]!.plural}</span>
                  </span>
                </span>
              ))}
            </div>
          )}
        </DialogHeader>

        {paso === 0 && <TengoCodigo onEntro={onCreated} />}

        {paso === 0 ? (
          <form onSubmit={siguiente} className="mt-2 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="nombre">Nombre de la finca *</Label>
              <Input id="nombre" placeholder="Ej: La Esperanza" value={nombre} onChange={e => setNombre(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="municipio">Municipio</Label>
                <Input id="municipio" placeholder="Ej: Montería" value={municipio} onChange={e => setMunicipio(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Departamento</Label>
                <Select
                  value={departamento}
                  onValueChange={(v: string | null) => setDepartamento(v ?? '')}
                  items={Object.fromEntries(DEPARTAMENTOS.map(d => [d, d]))}
                >
                  <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                  <SelectContent>
                    {DEPARTAMENTOS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="area_valor">Área de la finca</Label>
              <div className="grid grid-cols-2 gap-3">
                <Input id="area_valor" type="number" step="0.01" min="0" placeholder="Ej: 120.5" value={areaValor} onChange={e => setAreaValor(e.target.value)} />
                <Select
                  value={areaUnidad}
                  onValueChange={v => setAreaUnidad(v ?? 'ha')}
                  items={{ ha: 'Hectáreas', m2: 'Metros cuadrados (m²)', ...Object.fromEntries(unidadesGuardadas.map(u => [u, u])), [UNIDAD_OTRA]: 'Otra unidad...' }}
                >
                  <SelectTrigger><SelectValue placeholder="Unidad" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ha">Hectáreas</SelectItem>
                    <SelectItem value="m2">Metros cuadrados (m²)</SelectItem>
                    {unidadesGuardadas.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                    <SelectItem value={UNIDAD_OTRA}>Otra unidad...</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {areaUnidad === UNIDAD_OTRA && (
                <Input
                  placeholder="Nombre de la unidad (Ej: fanegadas)"
                  value={unidadOtra}
                  onChange={e => setUnidadOtra(e.target.value)}
                  className="mt-1.5"
                />
              )}
            </div>
            <div className="space-y-1.5">
              <Label>¿Qué produce la finca? *</Label>
              <p className="text-xs text-gray-400">Marca todo lo que produce la finca: el panel mostrará lo de cada producción.</p>
              <div className="grid grid-cols-3 gap-2">
                {ESPECIES_FINCA.map(esp => {
                  const elegida = especies.includes(esp.value)
                  return (
                    <button
                      key={esp.value}
                      type="button"
                      onClick={() => alternarEspecie(esp.value)}
                      aria-pressed={elegida}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-xs font-medium transition-colors',
                        elegida ? 'border-green-600 bg-green-50 text-green-800 ring-2 ring-green-600/20' : 'border-gray-200 text-gray-500 hover:border-gray-300',
                      )}
                    >
                      <Ic n={esp.icon} className="size-5" />
                      {NOMBRE_ESPECIE[esp.value]}
                    </button>
                  )
                })}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creando...' : conLugares.length > 0 ? `Siguiente: ${LUGAR[conLugares[0]]!.plural}` : 'Crear finca'}
            </Button>
          </form>
        ) : (
          <div className="mt-2 space-y-4">
            <div className="space-y-2">
              <div className={cn('grid gap-2 px-1 text-xs font-medium text-gray-500', esCorral ? 'grid-cols-[1fr_6.5rem_7.5rem_2rem]' : 'grid-cols-[1fr_8rem_2rem]')}>
                <span>Nombre {femenino ? 'de la' : 'del'} {lugar.singular}</span>
                <span>Medida (m²)</span>
                {esCorral && <span>Para qué es</span>}
                <span />
              </div>
              {galpones.map((g, i) => (
                <div key={i} className={cn('grid items-center gap-2', esCorral ? 'grid-cols-[1fr_6.5rem_7.5rem_2rem]' : 'grid-cols-[1fr_8rem_2rem]')}>
                  <Input placeholder={`Ej: ${lugar.base} A`} value={g.nombre} onChange={e => setGalpon(i, 'nombre', e.target.value)} />
                  <Input type="number" min="0" step="0.1" placeholder={esCorral ? 'Opcional' : 'Ej: 500'} value={g.area_m2} onChange={e => setGalpon(i, 'area_m2', e.target.value)} />
                  {esCorral && (
                    <Select
                      value={g.uso}
                      onValueChange={v => setGalpon(i, 'uso', v ?? '')}
                      items={Object.fromEntries(USOS_CORRAL.map(u => [u.value, u.label]))}
                    >
                      <SelectTrigger className="w-full"><SelectValue placeholder="Elegir..." /></SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>{USOS_CORRAL.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                  {galpones.length > 1 ? (
                    <Button
                      type="button" variant="ghost" size="sm" className="h-9 w-8 p-0 text-red-600"
                      onClick={() => setGalpones(prev => prev.filter((_, j) => j !== i))}
                    >
                      <Ic n="borrar" />
                    </Button>
                  ) : <span />}
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={agregarGalpon}>
                <Ic n="mas" /> Agregar {lugar.singular}
              </Button>
            </div>
            {especie === 'aves_ponedoras' && (
              <div className="space-y-2 rounded-lg border border-gray-200 p-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">Precio de venta por huevo <span className="font-normal text-gray-400">(opcional)</span></p>
                  <p className="text-xs text-gray-500">Uno por tamaño. Puedes dejarlos vacíos y ponerlos después en Ventas de la finca.</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {TAMANOS_HUEVO.map(t => (
                    <div key={t.key} className="space-y-1">
                      <Label className="text-xs">{t.label}</Label>
                      <CurrencyInput placeholder="$" value={preciosHuevo[t.key] ?? ''}
                        onValueChange={v => setPreciosHuevo(prev => ({ ...prev, [t.key]: v ?? '' }))} />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {esCorral && (
              <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                Una nave por etapa. Cría: {USOS_CORRAL.filter(u => u.grupo === 'cria').map(u => u.label.toLowerCase()).join(', ')}.
                Engorde: {USOS_CORRAL.filter(u => u.grupo === 'engorde').map(u => u.label.toLowerCase()).join(', ')}.
                Los corrales de cada nave y las jaulas o parideras se agregan después en Datos de la finca.
              </p>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" disabled={loading} onClick={() => setPaso(paso - 1)}>
                Atrás
              </Button>
              <Button type="button" className="flex-1" disabled={loading} onClick={continuar}>
                {loading ? 'Creando...' : ultimoPaso ? 'Guardar y ver el resumen' : `Siguiente: ${LUGAR[conLugares[paso]]!.plural}`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Para quien trabaja en una finca ajena: entra con el código que le dio el administrador. */
function TengoCodigo({ onEntro }: { onEntro: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [entrando, setEntrando] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    if (!codigo.trim()) return
    setEntrando(true)
    try {
      const r = await usarCodigoFinca(createClient(), codigo)
      toast.success(`Entraste a ${r.fincaNombre}`)
      onEntro()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'El código no sirvió')
    }
    setEntrando(false)
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)}
        className="mt-1 w-full rounded-xl border border-dashed border-green-300 bg-green-50/60 px-3 py-2.5 text-left text-sm text-green-900 hover:bg-green-50">
        <span className="font-medium">¿Trabajas en una finca que ya está en la app?</span>{' '}
        <span className="text-green-700 underline underline-offset-2">Tengo un código</span>
      </button>
    )
  }
  return (
    <form onSubmit={entrar} className="mt-1 space-y-2 rounded-xl border border-green-200 bg-green-50/60 p-3">
      <Label htmlFor="codigo-finca">Código de la finca</Label>
      <div className="flex gap-2">
        <Input id="codigo-finca" autoFocus placeholder="Ej: AVI-7K3P" value={codigo}
          onChange={e => setCodigo(e.target.value.toUpperCase())} className="font-mono tracking-wider" />
        <Button type="submit" disabled={entrando || !codigo.trim()} className="bg-green-700 text-white hover:bg-green-800">
          {entrando ? 'Entrando…' : 'Entrar'}
        </Button>
      </div>
      <p className="text-xs text-gray-500">Te lo da el administrador de la finca. Entras con el rol que él eligió.</p>
    </form>
  )
}
