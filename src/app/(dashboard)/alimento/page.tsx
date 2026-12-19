'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useFinca } from '@/components/agro/FincaProvider'
import { useVerDinero } from '@/components/agro/RolProvider'
import { cn } from '@/lib/utils'
import FincaPrimero from '@/components/agro/aves/FincaPrimero'
import EditarFincaModal from '@/components/agro/EditarFincaModal'
import { fincaConUbicacion } from '@/lib/registroFinca'
import TabAlimentoAves from '@/components/agro/alimento/aves/TabAlimentoAves'
import TabAlimentoGenerico from '@/components/agro/comun/TabAlimentoGenerico'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ESPECIES_FINCA, unaSolaEspecie, type EspecieFinca } from '@/lib/especies'
import { CONFIG_ESPECIES } from '@/lib/especiesConfig'
import type { Database } from '@/types/database'
import { Ic } from '@/components/ui/icon'
import FranjaSeccion from '@/components/ui/widgets/FranjaSeccion'

type LoteAves = Database['public']['Tables']['lotes_aves']['Row']
type LoteSimple = { id: string; finca_id: string; nombre: string }

export default function AlimentoPage() {
  const { fincaActual, loading: fincaLoading, refetch } = useFinca()
  const verDinero = useVerDinero()
  const supabase = createClient()

  const especies = (fincaActual?.tipo_produccion ?? []) as EspecieFinca[]
  const [especieActiva, setEspecieActiva] = useState<EspecieFinca | null>(null)
  const [lotesAves, setLotesAves] = useState<LoteAves[]>([])
  const [lotesCerdos, setLotesCerdos] = useState<LoteSimple[]>([])
  const [lotesPollo, setLotesPollo] = useState<LoteSimple[]>([])
  const [loadingLotes, setLoadingLotes] = useState(true)
  // CB-62: en ponedoras el alimento espera a la información de la finca (ubicación y un galpón).
  // Una finca que ya tiene alimento o lotes no se bloquea.
  const [avesHay, setAvesHay] = useState({ galpones: true, empezada: true })
  const [modalFinca, setModalFinca] = useState(false)
  // Al llegar desde un galpón ("Registrar alimento"), la pestaña abre con ese galpón
  const [loteInicial, setLoteInicial] = useState<string | null>(null)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('lote')
    if (id) { setLoteInicial(id); setEspecieActiva('aves_ponedoras') }
  }, [])

  useEffect(() => {
    if (especies.length > 0 && !especieActiva) setEspecieActiva(especies[0])
  }, [especies, especieActiva])

  const fetchLotes = useCallback(async (silencioso = false) => {
    if (!fincaActual) return
    if (!silencioso) setLoadingLotes(true)
    const contar = { count: 'exact' as const, head: true }
    const [avesRes, cerdosRes, polloRes, galpones, tipos, todosLotes] = await Promise.all([
      supabase.from('lotes_aves').select('*').eq('finca_id', fincaActual.id)
        .in('estado', ['activo', 'preparacion']).order('created_at', { ascending: false }),
      supabase.from('lotes_cerdos').select('id, finca_id, nombre').eq('finca_id', fincaActual.id)
        .eq('estado', 'activo').order('created_at', { ascending: false }),
      supabase.from('lotes_pollo').select('id, finca_id, nombre').eq('finca_id', fincaActual.id)
        .eq('estado', 'activo').order('created_at', { ascending: false }),
      supabase.from('instalaciones').select('id', contar).eq('finca_id', fincaActual.id).eq('especie', 'aves_ponedoras'),
      supabase.from('tipos_alimento_aves').select('id', contar).eq('finca_id', fincaActual.id),
      supabase.from('lotes_aves').select('id', contar).eq('finca_id', fincaActual.id),
    ])
    setLotesAves(avesRes.data ?? [])
    setLotesCerdos(cerdosRes.data ?? [])
    setLotesPollo(polloRes.data ?? [])
    // Si una consulta falla (sin señal), no se bloquea
    setAvesHay({ galpones: !!galpones.error || !!galpones.count, empezada: !!tipos.error || !!todosLotes.error || !!tipos.count || !!todosLotes.count })
    setLoadingLotes(false)
    // Por el id: guardar un dato de la finca (sus líneas genéticas) no debe vaciar la pantalla
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fincaActual?.id, supabase])

  useEffect(() => { fetchLotes() }, [fetchLotes])

  if (fincaLoading) {
    return (
      <div className="p-4 md:p-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    )
  }

  if (!fincaActual || especies.length === 0) {
    return (
      <div className="p-4 md:p-8">
        <Card className="border-dashed border-gray-300">
          <CardContent className="py-16 text-center">
            <p className="text-4xl mb-2"><Ic n="alimento" /></p>
            <p className="text-gray-600 font-medium">Sin especies configuradas</p>
            <p className="text-sm text-gray-400">Configura las especies de tu finca para ver esta sección</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const conUbicacion = fincaConUbicacion(fincaActual)
  const esperaFinca = !fincaActual.registro_completo_en && !avesHay.empezada && !(conUbicacion && avesHay.galpones)

  const cabeza = (acciones: ReactNode) => (
    <div className="space-y-4">
      <FranjaSeccion corta titulo="Alimento" acciones={acciones}
        detalle={`${verDinero ? 'Consumo, bodega y costos' : 'Consumo y bodega'} de ${fincaActual.nombre}`} />
      {/* Con una sola especie no hay entre qué elegir: la barra sobra */}
      {!unaSolaEspecie(fincaActual.tipo_produccion) && (
        <div className="superficie flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1">
          {ESPECIES_FINCA.filter(e => especies.includes(e.value)).map(esp => (
            <button key={esp.value} onClick={() => setEspecieActiva(esp.value)}
              className={cn('inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                especieActiva === esp.value ? 'bg-green-50 text-monte' : 'text-gray-500 hover:text-tinta')}>
              <Ic n={esp.icon} className="size-4" /> {esp.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-4 p-4 md:p-8">
      {modalFinca && (
        <EditarFincaModal open onClose={() => { setModalFinca(false); fetchLotes(true) }} finca={fincaActual} onUpdated={refetch} />
      )}
      {/* En ponedoras la franja la pinta la pestaña, con sus botones */}
      {!(especieActiva === 'aves_ponedoras' && !loadingLotes && !esperaFinca) && cabeza(null)}

      {especieActiva === 'aves_ponedoras' && (
        loadingLotes ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
        ) : esperaFinca ? (
          <FincaPrimero faltaUbicacion={!conUbicacion} faltanGalpones={!avesHay.galpones} onEditarFinca={() => setModalFinca(true)} />
        ) : (
          <TabAlimentoAves key={loteInicial ?? 'todos'} cabeza={cabeza} modo="finca" fincaId={fincaActual.id} lotes={lotesAves} onLoteCambiado={() => fetchLotes(true)} loteInicialId={loteInicial} />
        )
      )}

      {especieActiva === 'cerdos' && (
        loadingLotes ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
        ) : (
          <TabAlimentoGenerico lotes={lotesCerdos} config={CONFIG_ESPECIES.cerdos} />
        )
      )}

      {especieActiva === 'pollo_engorde' && (
        loadingLotes ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
        ) : (
          <TabAlimentoGenerico lotes={lotesPollo} config={CONFIG_ESPECIES.pollo_engorde} />
        )
      )}
    </div>
  )
}
