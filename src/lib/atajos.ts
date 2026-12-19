import type { NombreIcono } from '@/components/ui/icon'
import type { Seccion } from '@/lib/roles'

/** Una cosa que la persona quiere hacer, dicha como la diría, y a dónde la lleva */
export interface Atajo { quiero: string; titulo: string; href: string; icono: NombreIcono; seccion: Seccion; registra: boolean }

interface Contexto {
  ve: (s: Seccion) => boolean
  especies: string[]
  /** El Dueño en «Solo ver resultados»: no se le ofrece anotar nada */
  soloVer: boolean
}

export function atajosDe({ ve, especies, soloVer }: Contexto): Atajo[] {
  const aves = especies.includes('aves_ponedoras')
  const cerdos = especies.includes('cerdos')
  const todos: (Atajo | false)[] = [
    aves && { quiero: 'Voy a anotar el día', titulo: 'Galpones', href: '/aves-ponedoras', icono: 'diario', seccion: 'galpones', registra: true },
    !aves && cerdos && { quiero: 'Voy a anotar algo de los cerdos', titulo: 'Naves', href: '/cerdos', icono: 'cerdo', seccion: 'galpones', registra: true },
    { quiero: 'Llegó o se acaba el alimento', titulo: 'Alimento', href: '/alimento', icono: 'alimento', seccion: 'alimento', registra: true },
    aves && { quiero: 'Vendí huevos o aves', titulo: 'Ventas de la finca', href: '/ventas', icono: 'recibo', seccion: 'ventas', registra: true },
    { quiero: 'Compré un insumo o un fármaco', titulo: 'Inventario', href: '/inventario', icono: 'inventario', seccion: 'inventario', registra: true },
    aves && { quiero: 'Qué toca vacunar', titulo: 'Calendario', href: '/calendario', icono: 'vacuna', seccion: 'sanidad', registra: false },
    { quiero: 'Cuánta plata entró y salió', titulo: 'Finanzas', href: '/finanzas', icono: 'dinero', seccion: 'finanzas', registra: false },
    { quiero: 'Cómo va la producción', titulo: 'Reportes', href: '/reportes', icono: 'grafica', seccion: 'reportes', registra: false },
    { quiero: 'Tareas, turnos y pagos', titulo: 'Equipo', href: '/operarios', icono: 'operario', seccion: 'equipo', registra: false },
  ]
  return todos.filter((a): a is Atajo => !!a && ve(a.seccion) && !(soloVer && a.registra))
}
