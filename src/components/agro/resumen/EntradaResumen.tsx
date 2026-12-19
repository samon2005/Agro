'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import NumeroAnimado from '@/components/ui/numero-animado'
import type { AlertaBandeja } from '@/components/ui/widgets/Alertas'

export interface CifraEntrada { titulo: string; icono: NombreIcono; valor: string; nota?: string; mal?: boolean; href?: string }

interface Props {
  nombre: string
  /** La finca y su municipio, después de la fecha */
  lugar: string
  /** Lo que pasa hoy, en una frase */
  frase: string
  boton: { texto: string; href: string } | null
  /** Solo para quien configura la finca */
  onEditarFinca?: () => void
  cifras: CifraEntrada[]
  alertas: AlertaBandeja[]
  /** Las pestañas por especie, en las fincas que tienen varias */
  pestanas?: ReactNode
  /** El paso a paso del registro y otros avisos, justo debajo de las cifras */
  avisos?: ReactNode
}

const PUNTO = { urgente: 'bg-red-500', revisar: 'bg-yema-500', info: 'bg-green-500' }
const ORDEN = { urgente: 0, revisar: 1, info: 2 }

/** «SERGIO» o «sergio» se saludan como «Sergio» */
const conMayuscula = (n: string) => n.charAt(0).toLocaleUpperCase('es-CO') + n.slice(1).toLocaleLowerCase('es-CO')

/** La unidad (kg, %) va más pequeña que el número */
function Valor({ texto }: { texto: string }) {
  const partes = texto.match(/^(.*\d)\s?(kg|%|mil|M)$/)
  if (!partes) return <NumeroAnimado texto={texto} />
  return <><NumeroAnimado texto={partes[1]} /><span className="ml-1 text-lg font-semibold text-gray-400">{partes[2]}</span></>
}

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

/** La entrada del Resumen: saludo, el botón del día, las cifras grandes y lo que hay que atender. */
export default function EntradaResumen({ nombre, lugar, frase, boton, onEditarFinca, cifras, alertas, pestanas, avisos }: Props) {
  const [todas, setTodas] = useState(false)
  const lista = [...alertas].sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel])
  const vistas = todas ? lista : lista.slice(0, 3)
  const fecha = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="space-y-8">
      <div>
        {/* La franja verde llega de lado a lado, aunque el contenido vaya centrado */}
        <div className="relative isolate -mx-4 -mt-4 px-4 pt-7 pb-20 text-white [border-image:linear-gradient(180deg,#0f4630,#185a3e)_fill_0//0_100vmax] [clip-path:inset(0_-100vmax)] md:-mx-8 md:-mt-8 md:px-8 md:pt-9">
          {/* El símbolo de la marca, muy suave, llena el lado derecho */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 max-md:overflow-x-clip">
            <div className="absolute -top-24 right-0 size-80 rounded-full bg-yema-400/15 blur-3xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/engranja-simbolo-sobre-monte.svg" alt="" className="absolute right-0 -bottom-16 size-72 opacity-[0.13] motion-safe:animate-[spin_24s_linear_infinite] md:right-40 md:size-96" />
          </div>
          {pestanas && <div className="mb-6">{pestanas}</div>}
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-green-100 ring-1 ring-white/10 first-letter:uppercase">{fecha}{lugar ? ` · ${lugar}` : ''}</p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-[2.75rem] md:leading-tight">{saludo()}{nombre ? <>, <span className="text-yema-400">{conMayuscula(nombre)}</span></> : ''}</h1>
              <p className="mt-1.5 text-base text-green-100/90">{frase}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onEditarFinca && (
                <button type="button" onClick={onEditarFinca}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20">
                  <Ic n="ubicacion" className="size-4 text-yema-400" /> Editar finca
                </button>
              )}
              {boton && (
                <Link href={boton.href} className="group inline-flex h-12 items-center gap-3 rounded-full bg-yema-400 pr-2 pl-6 text-sm font-semibold text-tinta shadow-lg shadow-black/20 hover:bg-yema-300">
                  {boton.texto}
                  <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-tinta text-yema-400 transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {cifras.length > 0 && (
          <div className={cn('relative -mt-12 grid grid-cols-2 gap-3 md:gap-4', cifras.length === 4 ? 'lg:grid-cols-4' : cifras.length === 3 && 'md:grid-cols-3')}>
            {cifras.map((c, i) => {
              const dentro = (
                <>
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', c.mal ? 'bg-red-50 text-red-600' : 'bg-green-50 text-monte')}>
                      <Ic n={c.icono} className="size-[18px]" />
                    </span>
                    <p className="min-w-0 text-sm leading-tight font-medium text-gray-500">{c.titulo}</p>
                  </div>
                  <p className={cn('mt-4 font-heading text-2xl font-bold whitespace-nowrap tabular-nums md:text-4xl', c.mal ? 'text-red-600' : 'text-tinta')}><Valor texto={c.valor} /></p>
                  <p className="mt-1 min-h-4 text-xs text-gray-500">{c.nota}</p>
                </>
              )
              const clase = 'superficie entra-en-fila block min-w-0 rounded-2xl p-4 md:p-5'
              const turno = { animationDelay: `${i * 70}ms` }
              return c.href
                ? <Link key={c.titulo} href={c.href} style={turno} className={cn(clase, 'hover:-translate-y-0.5')}>{dentro}</Link>
                : <div key={c.titulo} style={turno} className={clase}>{dentro}</div>
            })}
          </div>
        )}
      </div>

      {avisos}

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
            {vistas.map((a, i) => (
              <li key={a.id} style={{ animationDelay: `${150 + i * 80}ms` }} className="superficie entra-en-fila flex flex-col justify-between gap-4 rounded-2xl p-5">
                <div className="flex items-start gap-2.5">
                  <span className="relative mt-1.5 size-2.5 shrink-0" aria-label={a.nivel}>
                    {a.nivel === 'urgente' && <span aria-hidden className="absolute inset-0 rounded-full bg-red-500 opacity-60 motion-safe:animate-ping" />}
                    <span className={cn('absolute inset-0 rounded-full', PUNTO[a.nivel])} />
                  </span>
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
