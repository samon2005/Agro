'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

export interface Destino { href: string; titulo: string; detalle?: string; icono: NombreIcono }

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Buscador rápido (⌘K o Ctrl+K): se escribe lo que se quiere hacer y Enter lleva allá */
export default function Buscador({ destinos }: { destinos: Destino[] }) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [activo, setActivo] = useState(0)

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setTexto(''); setActivo(0); setAbierto(a => !a) }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const palabras = sinTildes(texto).split(/\s+/).filter(Boolean)
  const lista = destinos.filter(d => palabras.every(p => sinTildes(`${d.titulo} ${d.detalle ?? ''}`).includes(p)))

  function ir(d?: Destino) {
    if (!d) return
    setAbierto(false)
    router.push(d.href)
  }

  return (
    <>
      <button type="button" onClick={() => { setTexto(''); setActivo(0); setAbierto(true) }} aria-label="Buscar (Ctrl o Comando + K)"
        className="hidden size-9 shrink-0 items-center justify-center rounded-full text-green-100 hover:bg-white/10 hover:text-white md:flex">
        <Search className="size-[18px]" />
      </button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent showCloseButton={false} className="top-[18%] max-w-lg translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Buscar en la app</DialogTitle>
          <div className="flex items-center gap-3 border-b border-gray-100 px-4">
            <Search className="size-4 text-gray-400" />
            <input autoFocus value={texto} placeholder="¿Qué quieres hacer? Ej: alimento, vendí, vacunar…"
              onChange={e => { setTexto(e.target.value); setActivo(0) }}
              onKeyDown={e => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(a => Math.min(a + 1, lista.length - 1)) }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(a => Math.max(a - 1, 0)) }
                if (e.key === 'Enter') { e.preventDefault(); ir(lista[activo]) }
              }}
              className="h-14 w-full bg-transparent text-base outline-none placeholder:text-gray-400" />
          </div>
          <ul className="max-h-80 overflow-y-auto p-2">
            {lista.map((d, i) => (
              <li key={d.href + d.titulo}>
                <button type="button" onClick={() => ir(d)} onMouseEnter={() => setActivo(i)}
                  className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', i === activo && 'bg-green-50')}>
                  <Ic n={d.icono} className="size-[18px] shrink-0 text-monte" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-gray-900">{d.titulo}</span>
                    {d.detalle && <span className="block text-xs text-gray-500">{d.detalle}</span>}
                  </span>
                </button>
              </li>
            ))}
            {lista.length === 0 && <li className="px-3 py-6 text-center text-sm text-gray-500">No hay nada con «{texto}».</li>}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
