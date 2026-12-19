'use client'

import { Panel } from '@/components/agro/alimento/aves/PanelAlimento'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import { hoyLocal } from '@/lib/fechas'
import { restarDias } from '@/lib/reportes'
import { ETAPAS, fecha, mil, type Datos } from './tipos'
import { BarraMetaEmpresa } from './VistaPlan'
import type { Pestana } from './PanelEmpresa'

export default function VistaResumen({ datos, ir }: { datos: Datos; ir: (p: Pestana) => void }) {
  const hace7 = restarDias(hoyLocal(), 7)
  const activas = datos.fincas.filter(f => f.ultimo_registro && f.ultimo_registro >= hace7).length
  const clientes = datos.seguimiento.filter(s => s.estado === 'cliente').length
  const abiertos = datos.prospectos.filter(p => p.etapa !== 'ganado' && p.etapa !== 'perdido')
  const porHacer = abiertos.filter(p => p.fecha_siguiente).sort((a, b) => a.fecha_siguiente!.localeCompare(b.fecha_siguiente!)).slice(0, 5)
  const mayor = Math.max(1, ...ETAPAS.map(e => datos.prospectos.filter(p => p.etapa === e.id).length))
  const cifras: { icono: NombreIcono; titulo: string; valor: string; nota: string; a: Pestana }[] = [
    { icono: 'ubicacion', titulo: 'Fincas creadas', valor: mil(datos.fincas.length), nota: `${mil(clientes)} marcadas como cliente`, a: 'fincas' },
    { icono: 'tendencia', titulo: 'Activas esta semana', valor: mil(activas), nota: 'registraron producción en 7 días', a: 'fincas' },
    { icono: 'gallina', titulo: 'Aves en la app', valor: mil(datos.fincas.reduce((s, f) => s + Number(f.aves), 0)), nota: 'en galpones activos', a: 'fincas' },
    { icono: 'equipo', titulo: 'Prospectos abiertos', valor: mil(abiertos.length), nota: `${mil(datos.prospectos.length)} en total`, a: 'prospectos' },
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map(c => (
          <button key={c.titulo} type="button" onClick={() => ir(c.a)} className="superficie rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5">
            <span className="flex items-center gap-2 text-sm text-gray-500">
              <span className="flex size-9 items-center justify-center rounded-xl bg-green-50 text-monte"><Ic n={c.icono} className="size-4" /></span>{c.titulo}
            </span>
            <span className="mt-3 block font-heading text-3xl font-bold text-tinta tabular-nums">{c.valor}</span>
            <span className="text-xs text-gray-500">{c.nota}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel icono="equipo" titulo="Embudo de prospectos">
          {datos.prospectos.length === 0 ? <p className="text-sm text-gray-500">Todavía no hay prospectos. Agrega el primero en la pestaña Prospectos.</p> : (
            <ul className="space-y-3">
              {ETAPAS.map(e => {
                const n = datos.prospectos.filter(p => p.etapa === e.id).length
                return (
                  <li key={e.id}>
                    <p className="flex justify-between text-sm"><span className="text-gray-600">{e.texto}</span><span className="font-semibold text-tinta">{n}</span></p>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-monte" style={{ width: `${(n / mayor) * 100}%` }} /></div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
        <Panel icono="calendario" titulo="Lo que sigue con los prospectos">
          {porHacer.length === 0 ? <p className="text-sm text-gray-500">No hay próximos pasos con fecha.</p> : (
            <ul className="divide-y divide-gray-100">
              {porHacer.map(p => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0"><span className="block text-sm font-semibold text-tinta">{p.nombre}</span><span className="block text-xs text-gray-500">{p.siguiente || 'Sin detalle'}{p.responsable ? ` · ${p.responsable}` : ''}</span></span>
                  <span className={p.fecha_siguiente! < hoyLocal() ? 'shrink-0 text-xs font-semibold text-red-700' : 'shrink-0 text-xs text-gray-500'}>{fecha(p.fecha_siguiente!)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel icono="meta" titulo="Metas 2027">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">{datos.metas.map(m => <BarraMetaEmpresa key={m.id} meta={m} />)}</div>
      </Panel>
    </div>
  )
}
