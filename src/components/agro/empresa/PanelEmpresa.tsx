'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { db, type Datos } from './tipos'
import VistaResumen from './VistaResumen'
import VistaFincas from './VistaFincas'
import VistaProspectos from './VistaProspectos'
import VistaPlan from './VistaPlan'

export type Pestana = 'resumen' | 'fincas' | 'prospectos' | 'plan'
const PESTANAS: { id: Pestana; texto: string; icono: NombreIcono }[] = [
  { id: 'resumen', texto: 'Resumen', icono: 'resumen' },
  { id: 'fincas', texto: 'Fincas', icono: 'ubicacion' },
  { id: 'prospectos', texto: 'Prospectos', icono: 'equipo' },
  { id: 'plan', texto: 'Plan 2027', icono: 'meta' },
]

export default function PanelEmpresa() {
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState(false)

  const cargar = useCallback(async () => {
    const s = db()
    const [f, sg, p, t, m] = await Promise.all([
      s.rpc('panel_fincas'),
      s.from('seguimiento_fincas').select('finca_id, estado, notas'),
      s.from('prospectos').select('*').order('created_at', { ascending: false }),
      s.from('plan_empresa').select('clave, texto, borrador'),
      s.from('metas_empresa').select('*').order('area').order('created_at'),
    ])
    if ([f, sg, p, t, m].some(r => r.error)) { setError(true); return }
    setError(false)
    setDatos({ fincas: f.data ?? [], seguimiento: sg.data ?? [], prospectos: p.data ?? [], textos: t.data ?? [], metas: m.data ?? [] } as Datos)
  }, [])

  useEffect(() => { void Promise.resolve().then(cargar) }, [cargar])

  return (
    <div className="min-h-screen">
      <header className="bg-[linear-gradient(180deg,#0f4630,#185a3e)] pb-20 text-white">
        <div className="mx-auto max-w-[1240px] px-4 pt-5 md:px-8">
          <div className="flex items-center justify-between gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/engranja-horizontal-sobre-monte.svg" alt="Engranja" className="h-8 w-auto" />
            <Link href="/dashboard" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/20">Ir a la app</Link>
          </div>
          <h1 className="mt-8 text-3xl font-bold tracking-tight text-white md:text-[2.5rem]">Equipo Engranja</h1>
          <p className="mt-1 text-green-100/90">Las fincas, los prospectos y lo que queremos lograr en 2027</p>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-[1240px] space-y-5 px-4 pb-10 md:px-8">
        <nav className="superficie grid grid-cols-4 gap-1 rounded-3xl p-1.5 sm:flex sm:w-fit sm:rounded-full">
          {PESTANAS.map(p => (
            <button key={p.id} type="button" onClick={() => setPestana(p.id)} aria-pressed={pestana === p.id}
              className={cn('flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-xs font-semibold sm:flex-row sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm',
                pestana === p.id ? 'bg-monte text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-tinta')}>
              <Ic n={p.icono} className={cn('size-4', pestana === p.id ? 'text-yema-400' : 'text-monte')} />{p.texto}
            </button>
          ))}
        </nav>

        {error && <p className="superficie rounded-3xl p-5 text-sm text-red-700">No se pudo cargar la información. Recarga la página.</p>}
        {!datos ? (!error && <Skeleton className="h-64 w-full rounded-3xl" />)
          : pestana === 'resumen' ? <VistaResumen datos={datos} ir={setPestana} />
          : pestana === 'fincas' ? <VistaFincas datos={datos} recargar={cargar} />
          : pestana === 'prospectos' ? <VistaProspectos prospectos={datos.prospectos} recargar={cargar} />
          : <VistaPlan textos={datos.textos} metas={datos.metas} recargar={cargar} />}
      </main>
    </div>
  )
}
