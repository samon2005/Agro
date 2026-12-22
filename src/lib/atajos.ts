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
    aves && { quiero: 'Vendí huevos o aves', titulo: 'Ventas', href: '/ventas', icono: 'recibo', seccion: 'ventas', registra: true },
    { quiero: 'Compré un insumo o un fármaco', titulo: 'Inventario', href: '/inventario', icono: 'inventario', seccion: 'inventario', registra: true },
    aves && { quiero: 'Vacunar, desinfectar o llamar al veterinario', titulo: 'Bioseguridad', href: '/bioseguridad', icono: 'vacuna', seccion: 'galpones', registra: true },
    aves && { quiero: 'Qué toca esta semana', titulo: 'Calendario', href: '/calendario', icono: 'calendario', seccion: 'sanidad', registra: false },
    { quiero: 'Cuánta plata entró y salió', titulo: 'Finanzas', href: '/finanzas', icono: 'dinero', seccion: 'finanzas', registra: false },
    { quiero: 'Cómo va la producción', titulo: 'Reportes', href: '/reportes', icono: 'grafica', seccion: 'reportes', registra: false },
    { quiero: 'Tareas, turnos y pagos', titulo: 'Equipo', href: '/operarios', icono: 'operario', seccion: 'equipo', registra: false },
  ]
  return todos.filter((a): a is Atajo => !!a && ve(a.seccion) && !(soloVer && a.registra))
}

/** Una acción directa del Resumen: abre de una vez el formulario */
export interface AccionDirecta { texto: string; href: string; icono: NombreIcono }

/** Las cuatro acciones de todos los días, según la especie y lo que puede hacer la persona */
export function accionesDirectas({ ve, especies, soloVer, registraDinero, loteId }: Contexto & {
  /** Solo quien maneja la plata registra ventas y costos */
  registraDinero: boolean
  /** El galpón al que le falta el día de hoy */
  loteId?: string | null
}): AccionDirecta[] {
  if (soloVer) return []
  const aves = especies.includes('aves_ponedoras')
  const lugar = aves ? '/aves-ponedoras' : especies.includes('cerdos') ? '/cerdos' : '/pollo-engorde'
  const todas: (AccionDirecta | false)[] = [
    ve('galpones') && { texto: 'Registrar día', href: aves && loteId ? `${lugar}?lote=${loteId}&registrar=dia` : lugar, icono: 'diario' },
    ve('alimento') && { texto: 'Entrada de alimento', href: '/alimento?registrar=entrada', icono: 'alimento' },
    aves && ve('ventas') && { texto: 'Registrar venta', href: '/ventas?registrar=venta', icono: 'recibo' },
    registraDinero && ve('finanzas') && { texto: 'Registrar costo', href: '/finanzas?registrar=costo', icono: 'dinero' },
  ]
  return todas.filter((a): a is AccionDirecta => !!a)
}

/** El Resumen abre una sección con ?registrar=…: se lee una sola vez y se quita de la dirección */
export function tomarRegistro(cual: string): boolean {
  const params = new URLSearchParams(window.location.search)
  if (params.get('registrar') !== cual) return false
  params.delete('registrar')
  window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}`)
  return true
}
