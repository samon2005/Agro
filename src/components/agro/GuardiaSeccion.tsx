'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useFinca } from './FincaProvider'
import { useRolFinca, useRolListo, useSeccionesCategoria, useNombreCategoria, useVistaDueno } from './RolProvider'
import { permisos, seccionDeRuta, paginaInicio, NOMBRE_ROL } from '@/lib/roles'
import { ESPECIES_FINCA } from '@/lib/especies'
import { Ic } from '@/components/ui/icon'

/**
 * Cada rol solo entra a las secciones de su trabajo (lib/roles). Si alguien abre
 * una página que no le toca (con un enlace o escribiendo la dirección), ve un
 * aviso en vez de la página.
 */
export default function GuardiaSeccion({ children }: { children: React.ReactNode }) {
  const ruta = usePathname()
  const { fincaActual } = useFinca()
  const rol = useRolFinca()
  const listo = useRolListo()
  const secCategoria = useSeccionesCategoria()
  const nombreCategoria = useNombreCategoria()
  const router = useRouter()
  const { soloResultados } = useVistaDueno()
  const seccion = seccionDeRuta(ruta)
  const hrefGalpones = ESPECIES_FINCA.find(e => fincaActual?.tipo_produccion?.includes(e.value))?.href ?? null
  const inicio = paginaInicio(rol, hrefGalpones, secCategoria)
  const puede = permisos(rol, secCategoria)
  // CB-161: Bioseguridad la ve quien veía Sanitario en el galpón (el recolector solo ve Producción)
  const permitido = !fincaActual || !seccion || (listo && puede.ve(seccion) && !(puede.soloProduccion && ruta.startsWith('/bioseguridad')))
  // Quien no tiene Resumen (el recolector) entra directo a su primera página
  const irAlInicio = listo && !permitido && seccion === 'resumen' && inicio !== '/dashboard'
  useEffect(() => { if (irAlInicio) router.replace(inicio) }, [irAlInicio, inicio, router])

  if (!fincaActual || !seccion) return <>{children}</>
  if (!listo || irAlInicio) return <div className="p-8"><div data-slot="skeleton" className="h-64 rounded-xl" /></div>
  if (permitido) return <>{children}</>
  return (
    <div className="p-4 md:p-8">
      <div className="rounded-2xl border border-dashed border-gray-300 py-16 text-center">
        <p className="mb-2 text-4xl text-gray-400"><Ic n="bloqueado" /></p>
        {soloResultados ? <>
          <p className="font-medium text-gray-700">Estás en “Solo ver resultados”</p>
          <p className="mt-1 text-sm text-gray-500">Para ver esta sección y registrar, cambia “Cómo usas la app” en el menú, junto al nombre de la finca.</p>
        </> : <>
          <p className="font-medium text-gray-700">Esta sección no es parte de tu rol</p>
          <p className="mt-1 text-sm text-gray-500">Tu rol en {fincaActual.nombre}: {nombreCategoria ?? NOMBRE_ROL[rol]}. Si la necesitas, pídesela al administrador de la finca.</p>
        </>}
        <Link href={inicio} className="mt-4 inline-block text-sm font-medium text-green-800 hover:underline">{inicio === '/dashboard' ? 'Ir al Resumen' : 'Ir a mi inicio'}</Link>
      </div>
    </div>
  )
}
