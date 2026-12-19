'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { AlertaBandeja } from '@/components/ui/widgets/Alertas'

export interface CifraEntrada { titulo: string; valor: string; nota?: string; mal?: boolean; href?: string }

interface Props {
  nombre: string
  /** La finca y su municipio, después de la fecha */
  lugar: string
  /** Lo que pasa hoy, en una frase */
  frase: string
  boton: { texto: string; href: string } | null
  cifras: CifraEntrada[]
  alertas: AlertaBandeja[]
  /** Las pestañas por especie, en las fincas que tienen varias */
  pestanas?: ReactNode
}

const PUNTO = { urgente: 'bg-red-500', revisar: 'bg-yema-500', info: 'bg-green-500' }
const ORDEN = { urgente: 0, revisar: 1, info: 2 }

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

/** La entrada del Resumen: saludo, el botón del día, las cifras grandes y lo que hay que atender. */
export default function EntradaResumen({ nombre, lugar, frase, boton, cifras, alertas, pestanas }: Props) {
  const [todas, setTodas] = useState(false)
  const lista = [...alertas].sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel])
  const vistas = todas ? lista : lista.slice(0, 3)
  const fecha = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="space-y-8">
      <div>
        {/* La franja verde llega de lado a lado, aunque el contenido vaya centrado */}
        <div className="-mx-4 -mt-4 bg-monte px-4 pt-8 pb-24 text-white [box-shadow:0_0_0_100vmax_var(--color-monte)] [clip-path:inset(0_-100vmax)] md:-mx-8 md:-mt-8 md:px-8 md:pt-10">
          {pestanas && <div className="mb-6">{pestanas}</div>}
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="text-sm text-green-200 first-letter:uppercase">{fecha}{lugar ? ` · ${lugar}` : ''}</p>
              <h1 className="mt-2 text-3xl font-bold text-white md:text-5xl">{saludo()}{nombre ? `, ${nombre}` : ''}</h1>
              <p className="mt-2 text-base text-green-100 md:text-lg">{frase}</p>
            </div>
            {boton && (
              <Link href={boton.href} className="inline-flex h-14 items-center rounded-full bg-yema-400 px-8 text-base font-semibold text-tinta hover:bg-yema-300">
                {boton.texto}
              </Link>
            )}
          </div>
        </div>

        {cifras.length > 0 && (
          <div className="superficie relative -mt-16 grid grid-cols-2 gap-y-6 rounded-3xl py-7 md:flex md:py-8">
            {cifras.map((c, i) => {
              const dentro = (
                <>
                  <p className="text-sm text-gray-500">{c.titulo}</p>
                  <p className={cn('mt-2 font-heading text-3xl font-bold whitespace-nowrap tabular-nums md:text-5xl', c.mal ? 'text-red-600' : 'text-tinta')}>{c.valor}</p>
                  {c.nota && <p className="mt-1 text-xs text-gray-500">{c.nota}</p>}
                </>
              )
              const clase = cn('block min-w-0 px-4 md:flex-1 md:px-8', i > 0 && 'md:border-l md:border-gray-200')
              return c.href
                ? <Link key={c.titulo} href={c.href} className={cn(clase, 'hover:opacity-75')}>{dentro}</Link>
                : <div key={c.titulo} className={clase}>{dentro}</div>
            })}
          </div>
        )}
      </div>

      {lista.length > 0 && (
        <section aria-label="Lo que hay que atender">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-tinta">Lo que hay que atender</h2>
            {lista.length > 3 && (
              <button type="button" onClick={() => setTodas(!todas)} aria-expanded={todas} className="text-sm font-medium text-gray-500 hover:text-tinta">
                {todas ? 'Ver menos' : `Ver los ${lista.length} →`}
              </button>
            )}
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {vistas.map(a => (
              <li key={a.id} className="superficie flex flex-col justify-between gap-4 rounded-2xl p-5">
                <div className="flex items-start gap-2.5">
                  <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', PUNTO[a.nivel])} aria-label={a.nivel} />
                  <p className="font-medium text-gray-800">{a.texto}</p>
                </div>
                {a.accion?.href && <Link href={a.accion.href} className="pl-5 text-sm font-semibold text-monte hover:underline">{a.accion.texto} →</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
