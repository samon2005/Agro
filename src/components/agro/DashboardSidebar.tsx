'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Ic, type NombreIcono } from '@/components/ui/icon'
import type { User } from '@supabase/supabase-js'
import { useFinca } from './FincaProvider'
import { useRolFinca, useRolListo, useEsAdmin, useSeccionesCategoria, useNombreCategoria, useVistaDueno } from './RolProvider'
import { toast } from 'sonner'
import { dbGenerico } from '@/lib/especiesConfig'
import { permisos, NOMBRE_ROL } from '@/lib/roles'
import NotificacionesPanel from './NotificacionesPanel'
import { ESPECIES_FINCA, nombreSeccion, type EspecieFinca } from '@/lib/especies'

interface Item { href: string; label: string; icon: NombreIcono }

const BASE_NAV_ITEMS: Item[] = [
  { href: '/inventario', label: 'Inventario', icon: 'inventario' },
]

/**
 * El menú del computador, plegado (solo íconos) o desplegado (CB-65). Se recuerda
 * por persona en cada navegador; por defecto, desplegado.
 */
const EVENTO_MENU = 'agro:menu-plegado'
function useMenuPlegado(userId: string): [boolean, (v: boolean) => void] {
  const clave = `${EVENTO_MENU}:${userId}`
  const plegado = useSyncExternalStore(
    avisar => {
      window.addEventListener(EVENTO_MENU, avisar)
      window.addEventListener('storage', avisar)
      return () => { window.removeEventListener(EVENTO_MENU, avisar); window.removeEventListener('storage', avisar) }
    },
    () => window.localStorage.getItem(clave) === '1',
    () => false,
  )
  return [plegado, v => { window.localStorage.setItem(clave, v ? '1' : '0'); window.dispatchEvent(new Event(EVENTO_MENU)) }]
}

export default function DashboardSidebar({ user }: { user: User }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { fincas, fincaActual, setFincaActual, salirDeFinca } = useFinca()
  const rolFinca = useRolFinca()
  const puede = permisos(rolFinca, useSeccionesCategoria())
  const nombreCategoria = useNombreCategoria()
  const rolListo = useRolListo()
  const esAdmin = useEsAdmin()
  // El administrador dentro de una finca ajena lo ve en el menú
  const fincaAjena = esAdmin && fincaActual != null && fincaActual.propietario_id !== user.id
  // En celular el menú es un cajón que se abre con el botón de arriba; en computador se pliega a solo íconos
  const [abierto, setAbierto] = useState(false)
  const [plegado, setPlegado] = useMenuPlegado(user.id)
  const vista = useVistaDueno()

  // CB-75: el Dueño elige cómo usa la app en esta finca
  async function cambiarVista(solo: boolean) {
    if (!fincaActual) return
    try {
      await vista.cambiar(solo)
    } catch {
      toast.error('No se pudo cambiar la vista'); return
    }
    if (solo) {
      const { count } = await dbGenerico(supabase).from('finca_miembros').select('perfil_id', { count: 'exact', head: true })
        .eq('finca_id', fincaActual.id).eq('rol', 'administrador')
      if (!count) toast.warning('Esta finca no tiene Administrador: nadie más va a registrar los datos. Puedes volver a registrar cuando quieras.')
      else toast.success('Ahora solo ves los resultados')
      router.push('/dashboard')
    } else toast.success('Ya ves todo y puedes registrar')
  }

  const especiesFinca = (fincaActual?.tipo_produccion ?? []) as EspecieFinca[]
  // El administrador fuera de una finca solo tiene su Resumen de fincas
  // Cada rol ve solo las secciones de su trabajo (lib/roles). Mientras llega el
  // rol de la finca, solo el Resumen, para no mostrar de más.
  const ve = (sec: Parameters<typeof puede.ve>[0]) => rolListo && puede.ve(sec)
  // CB-95: el cuadro con el nombre de la finca lleva al Resumen (el recolector no lo tiene, CB-12)
  const veResumen = rolListo && puede.ve('resumen')
  const enResumen = pathname === '/dashboard'
  const navItems: Item[] = esAdmin && !fincaActual ? [{ href: '/dashboard', label: 'Resumen de fincas', icon: 'admin' }] : [
    // CB-95: el Resumen se abre tocando el nombre de la finca, no desde el menú
    ...(ve('inventario') ? [BASE_NAV_ITEMS[0]] : []),
    ...(ve('finanzas') ? [{ href: '/finanzas', label: 'Finanzas', icon: 'dinero' as const }] : []),
    ...(ve('reportes') && especiesFinca.length > 0 ? [{ href: '/reportes', label: fincaActual?.sin_registro_ventas ? 'Análisis de producción' : 'Reportes', icon: 'grafica' as const }] : []),
    ...(ve('alimento') && especiesFinca.length > 0 ? [{ href: '/alimento', label: 'Alimento', icon: 'alimento' as const }] : []),
    ...(ve('galpones') ? ESPECIES_FINCA
      .filter(esp => especiesFinca.includes(esp.value))
      // Con una sola especie el menú dice el lugar ("Galpones", "Naves"):
      // nombrar la especie sobra cuando la finca solo trabaja esa.
      .map(esp => ({ href: esp.href, icon: esp.icon, label: nombreSeccion(esp.value, fincaActual?.tipo_produccion) })) : []),
    // Huevos y ventas son de la finca entera, no de un galpón: van debajo de Galpones
    ...(especiesFinca.includes('aves_ponedoras')
      ? [
          ...(ve('huevos') ? [{ href: '/huevos', label: 'Huevos de la finca', icon: 'huevo' as const }] : []),
          ...(ve('sanidad') ? [{ href: '/calendario', label: 'Calendario', icon: 'calendario' as const }] : []),
          ...(ve('ventas') ? [{ href: '/ventas', label: 'Ventas de la finca', icon: 'recibo' as const }] : []),
        ]
      : []),
    // La historia de la cría (servicios, partos, destetes y lechones) va debajo de Naves
    ...(ve('historial') && especiesFinca.includes('cerdos') ? [{ href: '/historial', label: 'Historial', icon: 'agenda' as const }] : []),
    // Operarios: el equipo completo, la nómina o las tareas propias, según el rol
    ...(ve('equipo') ? [{ href: '/operarios', label: 'Equipo', icon: 'operario' as const }]
      : ve('nomina') ? [{ href: '/operarios', label: 'Nómina', icon: 'equipo' as const }] : []),
    // Cada persona tiene su perfil: progreso, nómina, turnos y tareas
    { href: '/perfil', label: 'Mi perfil', icon: 'operario' as const },
  ]

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const nombre = (user.user_metadata?.full_name as string) ?? 'Usuario'
  const initials = nombre
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || (user.email?.[0].toUpperCase() ?? 'U')

  return (
    <>
      {/* Celular: barra superior con el botón del menú */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-black/5 bg-sidebar px-3 md:hidden">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={abierto}
          className="flex size-9 items-center justify-center rounded-lg text-gray-700 hover:bg-white"
        >
          <Menu className="size-5" />
        </button>
        <span className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-md bg-green-600 text-white">
            <Ic n="hoja" className="size-3.5" strokeWidth={2} />
          </span>
          <span className="font-heading text-lg font-medium tracking-tight text-gray-900">AgroGestión</span>
        </span>
        {fincaActual && veResumen ? (
          <Link href="/dashboard" className="ml-auto min-w-0 truncate rounded-md px-1.5 py-1 text-xs font-medium text-gray-700 hover:bg-white">{fincaActual.nombre}</Link>
        ) : (
          <span className="ml-auto min-w-0 truncate text-xs text-gray-500">{fincaActual?.nombre}</span>
        )}
        {/* La campana queda a la vista aunque el menú esté escondido (CB-65) */}
        <div className="shrink-0"><NotificacionesPanel /></div>
      </header>

      {/* Fondo oscuro que cierra el menú del celular */}
      {abierto && (
        <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setAbierto(false)} aria-hidden />
      )}

      <aside className={cn(
        'flex w-60 shrink-0 flex-col bg-sidebar',
        'fixed inset-y-0 left-0 z-50 transition-[translate,width] duration-200 md:relative md:z-30 md:translate-none',
        plegado && 'md:w-[4.5rem]',
        abierto ? 'translate-x-0 shadow-xl' : '-translate-x-full',
      )}>
      {/* Marca */}
      <div className={cn('flex items-center justify-between px-5 pt-6 pb-5', plegado && 'md:flex-col md:gap-3 md:px-0 md:pb-3')}>
        <Link href="/dashboard" className="flex items-center gap-2.5" title={plegado ? 'AgroGestión' : undefined}>
          <span className="flex size-8 items-center justify-center rounded-lg bg-green-600 text-white">
            <Ic n="hoja" className="size-4" strokeWidth={2} />
          </span>
          <span className={cn('font-heading text-[1.35rem] font-medium tracking-tight text-gray-900', plegado && 'md:hidden')}>
            AgroGestión
          </span>
        </Link>
        <div className="hidden md:block"><NotificacionesPanel /></div>
      </div>

      {esAdmin && !fincaActual && (
        <div className={cn('superficie mx-3 mb-4 rounded-xl px-3 py-2.5', plegado && 'md:hidden')}>
          <p className="flex items-center gap-1 text-[0.6875rem] font-medium text-gray-500"><Ic n="admin" className="size-3" /> Administrador de fincas</p>
          <p className="text-sm font-medium text-gray-800">{fincas.length} {fincas.length === 1 ? 'finca' : 'fincas'} a cargo</p>
        </div>
      )}

      {esAdmin && fincaActual && (
        <button
          type="button"
          onClick={() => { salirDeFinca(); setAbierto(false); router.push('/dashboard') }}
          title="Todas mis fincas"
          className={cn('mx-3 mb-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-green-800 hover:bg-white', plegado && 'md:justify-center')}
        >
          <Ic n="flecha" className="size-3.5 rotate-180" /> <span className={cn(plegado && 'md:hidden')}>Todas mis fincas</span>
        </button>
      )}

      {/* Plegado: el nombre de la finca sigue a la vista */}
      {fincaActual && plegado && (
        veResumen ? (
          <Link href="/dashboard" title={`${fincaActual.nombre}: ir al Resumen`}
            className={cn('mx-1.5 mb-3 hidden rounded-lg px-1 py-1 text-center text-[0.6875rem] leading-tight font-medium break-words md:line-clamp-3',
              enResumen ? 'bg-green-700 text-white' : 'text-gray-700 hover:bg-white', fincaAjena && 'ring-1 ring-amber-300')}>
            {fincaActual.nombre}
          </Link>
        ) : (
          <p title={fincaActual.nombre} className={cn('mx-1.5 mb-3 hidden rounded-lg px-1 py-1 text-center text-[0.6875rem] leading-tight font-medium break-words text-gray-700 md:line-clamp-3', fincaAjena && 'ring-1 ring-amber-300')}>
            {fincaActual.nombre}
          </p>
        )
      )}

      {fincaActual && (
        <div className={cn('superficie mx-3 mb-4 rounded-xl px-3 py-2.5', fincaAjena && 'ring-1 ring-amber-300', plegado && 'md:hidden')}>
          <p className="text-[0.6875rem] font-medium text-gray-500">Finca</p>
          {veResumen ? (
            <Link href="/dashboard" onClick={() => setAbierto(false)} title="Ir al Resumen de la finca"
              className={cn('-mx-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-sm font-medium transition-colors',
                enResumen ? 'bg-green-700 text-white' : 'text-gray-800 hover:bg-white hover:text-green-800')}>
              <span className="min-w-0 flex-1 truncate">{fincaActual.nombre}</span>
              <Ic n="flecha" className={cn('size-3.5 shrink-0', enResumen ? 'text-white' : 'text-gray-400')} />
            </Link>
          ) : (
            <p className="truncate text-sm font-medium text-gray-800">{fincaActual.nombre}</p>
          )}
          {/* Cambiar de finca sigue aquí, aparte del nombre */}
          {fincas.length > 1 && (
            <label className="mt-1 flex items-center gap-1 text-[0.6875rem] text-gray-500">
              <Ic n="repetir" className="size-3 shrink-0" />
              <select
                value={fincaActual.id}
                onChange={e => {
                  const f = fincas.find(x => x.id === e.target.value)
                  if (f) { setFincaActual(f); setAbierto(false) }
                }}
                aria-label="Cambiar de finca"
                className="min-w-0 flex-1 truncate rounded-md bg-transparent py-0.5 text-[0.6875rem] text-gray-600 outline-none hover:bg-white"
              >
                <option value={fincaActual.id} hidden>Cambiar de finca</option>
                {fincas.filter(f => f.id !== fincaActual.id).map(f => <option key={f.id} value={f.id}>{f.nombre}</option>)}
              </select>
            </label>
          )}
          {fincaAjena && (
            <p className="mt-1 flex items-center gap-1 text-[0.6875rem] text-amber-700">
              <Ic n="admin" className="size-3" /> Entraste como administrador
            </p>
          )}
          {!fincaAjena && (
            <p className="mt-0.5 text-[0.6875rem] text-gray-500">Tu rol: {nombreCategoria ?? NOMBRE_ROL[rolFinca]}</p>
          )}
          {vista.esDueno && (
            <label className="mt-1.5 block">
              <span className="text-[0.6875rem] text-gray-500">Cómo usas la app</span>
              <select value={vista.soloResultados ? 'solo' : 'todo'} onChange={e => cambiarVista(e.target.value === 'solo')}
                aria-label="Cómo usas la app"
                className="-ml-1 w-full truncate rounded-md bg-transparent py-0.5 text-xs font-medium text-gray-800 outline-none hover:bg-white">
                <option value="todo">Ver resultados y también registrar</option>
                <option value="solo">Solo ver resultados</option>
              </select>
            </label>
          )}
        </div>
      )}

      {/* Navegación */}
      <nav className="flex-1 space-y-0.5 px-3">
        {navItems.map(item => {
          const activo = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setAbierto(false)}
              title={plegado ? item.label : undefined}
              aria-label={item.label}
              className={cn(
                'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[0.875rem] font-medium transition-colors',
                plegado && 'md:justify-center md:px-0 md:py-2.5',
                activo
                  ? 'bg-green-700 text-white shadow-[0_6px_16px_-8px_rgb(42_93_34/60%)]'
                  : 'text-gray-600 hover:bg-white hover:text-gray-900'
              )}
            >
              <Ic
                n={item.icon}
                className={cn('size-[18px] transition-colors', activo ? 'text-white' : 'text-gray-400 group-hover:text-green-700')}
              />
              <span className={cn(plegado && 'md:hidden')}>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Plegar y desplegar: en celular el menú ya se esconde solo */}
      <div className="hidden px-3 md:block">
        <button type="button" onClick={() => setPlegado(!plegado)} aria-expanded={!plegado}
          aria-label={plegado ? 'Desplegar menú' : 'Plegar menú'} title={plegado ? 'Desplegar menú' : undefined}
          className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-gray-500 transition-colors hover:bg-white hover:text-gray-900', plegado && 'justify-center px-0')}>
          {plegado ? <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} /> : <><PanelLeftClose className="size-[18px]" strokeWidth={1.75} /> Plegar menú</>}
        </button>
      </div>

      {/* Usuario */}
      <div className="p-3">
        <div className={cn('superficie flex items-center gap-3 rounded-xl px-2.5 py-2', plegado && 'md:flex-col md:gap-1.5 md:px-1')}>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[0.6875rem] font-semibold text-white">
            {initials}
          </span>
          <div className={cn('min-w-0 flex-1', plegado && 'md:hidden')}>
            <p className="truncate text-sm font-medium text-gray-900">{nombre}</p>
            <p className="truncate text-xs text-gray-400">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <Ic n="salir" className="size-4" />
          </button>
        </div>
      </div>
      </aside>
    </>
  )
}
