'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronDown, Menu, X } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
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
import Buscador, { type Destino } from './Buscador'
import { atajosDe } from '@/lib/atajos'
import { ESPECIES_FINCA, nombreSeccion, type EspecieFinca } from '@/lib/especies'

interface Item { href: string; label: string; icon: NombreIcono }

const BASE_NAV_ITEMS: Item[] = [
  { href: '/inventario', label: 'Inventario', icon: 'inventario' },
]

/** El menú de la cuenta pide al Resumen abrir «Editar finca» */
export const EVENTO_DATOS_FINCA = 'agro:datos-finca'

export default function BarraSuperior({ user }: { user: User }) {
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
  // En celular las secciones van en un cajón; la cuenta (finca, rol, salir) en el menú del círculo
  const [abierto, setAbierto] = useState(false)
  const [cuenta, setCuenta] = useState(false)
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
          ...(ve('huevos') ? [{ href: '/huevos', label: 'Huevos', icon: 'huevo' as const }] : []),
          // CB-161: vacunaciones, veterinarios y desinfecciones de toda la finca
          ...(ve('galpones') && !puede.soloProduccion ? [{ href: '/bioseguridad', label: 'Bioseguridad', icon: 'vacuna' as const }] : []),
          ...(ve('sanidad') ? [{ href: '/calendario', label: 'Calendario', icon: 'calendario' as const }] : []),
          ...(ve('ventas') ? [{ href: '/ventas', label: 'Ventas', icon: 'recibo' as const }] : []),
        ]
      : []),
    // La historia de la cría (servicios, partos, destetes y lechones) va debajo de Naves
    ...(ve('historial') && especiesFinca.includes('cerdos') ? [{ href: '/historial', label: 'Historial', icon: 'agenda' as const }] : []),
    // Operarios: el equipo completo, la nómina o las tareas propias, según el rol
    ...(ve('equipo') ? [{ href: '/operarios', label: 'Equipo', icon: 'operario' as const }]
      : ve('nomina') ? [{ href: '/operarios', label: 'Nómina', icon: 'equipo' as const }] : []),
  ]

  // El buscador (⌘K): las secciones del menú, con lo que se suele querer hacer en cada una
  const atajos = rolListo ? atajosDe({ ve: puede.ve, especies: especiesFinca, soloVer: vista.soloResultados }) : []
  const destinos: Destino[] = [
    ...navItems.map(i => ({ href: i.href, titulo: i.label, icono: i.icon, detalle: atajos.find(a => a.href === i.href)?.quiero })),
    { href: '/perfil', titulo: 'Mi perfil', icono: 'operario', detalle: 'Mis tareas, turnos y pagos' },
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

  const activo = (href: string) => pathname === href || pathname.startsWith(href + '/')
  const cerrar = () => { setAbierto(false); setCuenta(false) }

  return (
    <header className="relative z-30 shrink-0 bg-monte text-white">
      <div className="flex items-center gap-x-3 px-3 md:flex-wrap md:px-6 min-[1440px]:flex-nowrap">
        <div className="flex h-16 shrink-0 items-center gap-2">
          <button type="button" onClick={() => setAbierto(true)} aria-label="Abrir menú" aria-expanded={abierto}
            className="flex size-9 items-center justify-center rounded-full hover:bg-white/10 md:hidden">
            <Menu className="size-5" />
          </button>
          <Link href="/dashboard" onClick={cerrar} aria-label="Engranja: ir al Resumen" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/engranja-horizontal-sobre-monte.svg" alt="Engranja" className="h-6 w-auto md:h-7" />
          </Link>
        </div>

        {/* Las secciones: en pantallas anchas en la misma línea; si no caben, en su propia línea */}
        <nav aria-label="Secciones" className="order-last hidden w-full min-w-0 overflow-x-auto pb-2.5 md:block min-[1440px]:order-none min-[1440px]:w-auto min-[1440px]:flex-1 min-[1440px]:pb-0">
          <ul className="mx-auto flex w-max gap-1">
            {navItems.map(item => (
              <li key={item.href}>
                <Link href={item.href} onClick={cerrar} aria-current={activo(item.href) ? 'page' : undefined}
                  className={cn('block rounded-full px-3.5 py-2 text-[0.84375rem] font-medium whitespace-nowrap transition-colors',
                    activo(item.href) ? 'bg-yema-400 text-tinta' : 'text-green-100 hover:bg-white/10 hover:text-white')}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex h-16 min-w-0 items-center gap-1.5">
          {/* Con varias fincas, el nombre es el menú para cambiar de una a otra; con una sola, lleva al Resumen */}
          {fincaActual && (fincas.length > 1 ? (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label={`Finca ${fincaActual.nombre}: cambiar de finca`}
                className={cn('flex max-w-[7.5rem] min-w-0 items-center gap-1 rounded-full py-1.5 pr-2 pl-3 text-xs font-semibold md:max-w-[10rem] lg:max-w-[14rem]',
                  pathname === '/dashboard' ? 'bg-yema-400 text-tinta' : 'bg-white/10 text-white hover:bg-white/20', fincaAjena && 'ring-1 ring-amber-300')}>
                <span className="truncate">{fincaActual.nombre}</span>
                <ChevronDown className="size-3.5 shrink-0 opacity-70" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
                {veResumen && (
                  <DropdownMenuItem onClick={() => { cerrar(); router.push('/dashboard') }} className="cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium">
                    <Ic n="resumen" className="size-4 text-monte" /> Resumen de la finca
                  </DropdownMenuItem>
                )}
                <p className="px-3 pt-2 pb-1 text-xs font-medium text-gray-500">Cambiar de finca</p>
                {fincas.map(f => (
                  <DropdownMenuItem key={f.id} onClick={() => { setFincaActual(f); cerrar() }}
                    className={cn('cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm', f.id === fincaActual.id && 'bg-green-50 font-semibold')}>
                    <Ic n={f.id === fincaActual.id ? 'listo' : 'ubicacion'} className="size-4 text-monte" /> <span className="truncate">{f.nombre}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : veResumen ? (
            <Link href="/dashboard" onClick={cerrar} title="Ir al Resumen de la finca" aria-current={pathname === '/dashboard' ? 'page' : undefined}
              className={cn('max-w-[7.5rem] truncate rounded-full px-3 py-1.5 text-xs font-semibold md:max-w-[10rem] lg:max-w-[14rem]',
                pathname === '/dashboard' ? 'bg-yema-400 text-tinta' : 'bg-white/10 text-white hover:bg-white/20', fincaAjena && 'ring-1 ring-amber-300')}>
              {fincaActual.nombre}
            </Link>
          ) : (
            <span className="max-w-[10rem] truncate rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">{fincaActual.nombre}</span>
          ))}
          <Buscador destinos={destinos} />
          <div className="shrink-0 [&>div>button]:rounded-full [&>div>button]:text-green-100 [&>div>button:hover]:bg-white/10 [&>div>button:hover]:text-white">
            <NotificacionesPanel />
          </div>
          <div className="relative shrink-0">
            <button type="button" onClick={() => setCuenta(!cuenta)} aria-expanded={cuenta} aria-label="Tu cuenta y tu finca"
              className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 hover:bg-white/10">
              <span className="flex size-8 items-center justify-center rounded-full bg-yema-400 text-[0.6875rem] font-bold text-tinta">{initials}</span>
              <ChevronDown className="size-3.5 text-green-100 max-[400px]:hidden" />
            </button>
            {cuenta && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setCuenta(false)} aria-hidden />
                <div className="absolute top-full right-0 z-50 mt-2 w-72 space-y-3 rounded-2xl border border-gray-200 bg-white p-3 text-gray-800 shadow-[0_20px_50px_-20px_rgb(12_32_24/45%)] animate-in fade-in-0 slide-in-from-top-1">
                  <div className="min-w-0 px-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{nombre}</p>
                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                  </div>

                  {esAdmin && !fincaActual && (
                    <p className="rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600"><Ic n="admin" className="size-3" /> Administrador de fincas · {fincas.length} {fincas.length === 1 ? 'finca' : 'fincas'} a cargo</p>
                  )}

                  {fincaActual && (
                    <div className={cn('space-y-2 rounded-xl bg-gray-50 px-3 py-2.5', fincaAjena && 'ring-1 ring-amber-300')}>
                      <div>
                        <p className="text-[0.6875rem] font-medium text-gray-500">Finca</p>
                        <p className="truncate text-sm font-semibold">{fincaActual.nombre}</p>
                        <p className="text-[0.6875rem] text-gray-500">
                          {fincaAjena ? <span className="text-amber-700">Entraste como administrador</span> : <>Tu rol: {nombreCategoria ?? NOMBRE_ROL[rolFinca]}</>}
                        </p>
                      </div>
                      {vista.esDueno && (
                        <label className="block">
                          <span className="text-[0.6875rem] text-gray-500">Cómo usas la app</span>
                          <select value={vista.soloResultados ? 'solo' : 'todo'} onChange={e => cambiarVista(e.target.value === 'solo')}
                            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                            <option value="todo">Ver resultados y también registrar</option>
                            <option value="solo">Solo ver resultados</option>
                          </select>
                        </label>
                      )}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    {esAdmin && fincaActual && (
                      <button type="button" onClick={() => { salirDeFinca(); cerrar(); router.push('/dashboard') }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium hover:bg-gray-100">
                        <Ic n="flecha" className="size-4 rotate-180" /> Todas mis fincas
                      </button>
                    )}
                    {fincaActual && puede.configurarFinca && !vista.soloResultados && (<>
                      <button type="button" onClick={() => {
                        cerrar()
                        if (pathname === '/dashboard') window.dispatchEvent(new Event(EVENTO_DATOS_FINCA))
                        else router.push('/dashboard?datos=finca')
                      }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium hover:bg-gray-100">
                        <Ic n="ajustes" className="size-4" /> Editar finca
                      </button>
                      <Link href="/arranque" onClick={cerrar} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium hover:bg-gray-100">
                        <Ic n="diario" className="size-4" /> Cargar datos viejos
                      </Link>
                    </>)}
                    <Link href="/perfil" onClick={cerrar} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium hover:bg-gray-100">
                      <Ic n="operario" className="size-4" /> Mi perfil
                    </Link>
                    <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
                      <Ic n="salir" className="size-4" /> Cerrar sesión
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Celular: el cajón de secciones */}
      {abierto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAbierto(false)} aria-hidden />
          <nav aria-label="Secciones" className="absolute inset-y-0 left-0 flex w-64 flex-col gap-1 overflow-y-auto bg-monte p-3 shadow-xl animate-in slide-in-from-left">
            <div className="mb-2 flex items-center justify-between px-2 pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/engranja-horizontal-sobre-monte.svg" alt="Engranja" className="h-6 w-auto" />
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar menú" className="rounded-full p-2 hover:bg-white/10"><X className="size-4" /></button>
            </div>
            {navItems.map(item => (
              <Link key={item.href} href={item.href} onClick={cerrar}
                className={cn('flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium', activo(item.href) ? 'bg-yema-400 text-tinta' : 'text-green-100 hover:bg-white/10')}>
                <Ic n={item.icon} className="size-[18px]" /> {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
