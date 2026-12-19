'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Ic } from '@/components/ui/icon'
import { ESPECIES_FINCA } from '@/lib/especies'
import { campo, db, ESTADOS_FINCA, fecha, mil, type Datos, type FincaPanel, type Seguimiento } from './tipos'

/** Todas las fincas de la app. Es de consulta: aquí solo se anota cómo va cada una con nosotros */
export default function VistaFincas({ datos, recargar }: { datos: Datos; recargar: () => Promise<void> }) {
  const [buscar, setBuscar] = useState('')
  const [estado, setEstado] = useState('')
  const seg = new Map(datos.seguimiento.map(s => [s.finca_id, s]))
  const q = buscar.trim().toLowerCase()
  const lista = datos.fincas.filter(f =>
    (!q || [f.nombre, f.municipio, f.departamento, f.propietario_nombre, f.propietario_correo].some(x => x?.toLowerCase().includes(q))) &&
    (!estado || (seg.get(f.id)?.estado ?? 'sin_clasificar') === estado))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar finca, dueño o municipio" aria-label="Buscar finca" className={`${campo} max-w-sm`} />
        <select value={estado} onChange={e => setEstado(e.target.value)} aria-label="Filtrar por estado" className={`${campo} w-48`}>
          <option value="">Todos los estados</option>
          {ESTADOS_FINCA.map(e => <option key={e.id} value={e.id}>{e.texto}</option>)}
        </select>
      </div>
      {lista.length === 0 ? <p className="superficie rounded-3xl p-6 text-sm text-gray-500">No hay fincas con ese filtro.</p> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lista.map(f => <Tarjeta key={f.id} finca={f} seguimiento={seg.get(f.id)} recargar={recargar} />)}
        </div>
      )}
    </div>
  )
}

function Tarjeta({ finca: f, seguimiento, recargar }: { finca: FincaPanel; seguimiento?: Seguimiento; recargar: () => Promise<void> }) {
  const [notas, setNotas] = useState(seguimiento?.notas ?? '')
  const especies = ESPECIES_FINCA.filter(e => f.tipo_produccion?.includes(e.value)).map(e => e.labelNav ?? e.label).join(', ') || 'Sin especie'

  async function guardar(cambio: Partial<Seguimiento>) {
    const { error } = await db().from('seguimiento_fincas').upsert({
      finca_id: f.id, estado: seguimiento?.estado ?? 'sin_clasificar', notas: notas.trim() || null, ...cambio, updated_at: new Date().toISOString(),
    })
    if (error) { toast.error('No se pudo guardar'); return }
    toast.success('Guardado')
    await recargar()
  }

  return (
    <article className="superficie flex flex-col gap-3 rounded-3xl p-5">
      <div>
        <h3 className="text-lg font-bold break-words text-tinta">{f.nombre}</h3>
        <p className="flex items-center gap-1 text-xs text-gray-500"><Ic n="ubicacion" className="size-3" />{[f.municipio, f.departamento].filter(Boolean).join(', ') || 'Sin municipio'} · {especies}</p>
        <p className="mt-1 text-xs break-all text-gray-500">{f.propietario_correo ? `${f.propietario_nombre || 'Sin nombre'} · ${f.propietario_correo}` : 'Sin dueño asignado'}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-3">
        {[['Aves', mil(f.aves)], ['Personas', mil(f.miembros)], ['Último registro', f.ultimo_registro ? fecha(f.ultimo_registro) : '—']].map(([t, v]) => (
          <div key={t}><dt className="text-[0.6875rem] text-gray-500">{t}</dt><dd className="text-sm font-bold text-tinta">{v}</dd></div>
        ))}
      </dl>
      <select value={seguimiento?.estado ?? 'sin_clasificar'} onChange={e => guardar({ estado: e.target.value })} aria-label={`Estado de ${f.nombre}`} className={campo}>
        {ESTADOS_FINCA.map(e => <option key={e.id} value={e.id}>{e.texto}</option>)}
      </select>
      <textarea value={notas} onChange={e => setNotas(e.target.value)} onBlur={() => { if (notas.trim() !== (seguimiento?.notas ?? '')) guardar({ notas: notas.trim() || null }) }}
        rows={2} placeholder="Notas nuestras sobre esta finca" aria-label={`Notas de ${f.nombre}`} className={`${campo} h-auto py-2`} />
      <p className="text-[0.6875rem] text-gray-400">Creada el {fecha(f.created_at)}</p>
    </article>
  )
}
