import { Ic, type NombreIcono } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

/**
 * La pantalla de una sección sin nada registrado, con el mismo estilo de Galpones
 * sin alimento (CB-63): ícono, título grande, una frase y el botón del paso que
 * sigue. Quien no puede hacer ese paso ve a quién avisarle, sin botón (CB-96 y CB-97).
 */
export default function PantallaVacia({ icono, titulo, frase, boton, corta = false, children }: {
  icono: NombreIcono
  titulo: string
  frase?: string
  /** El paso que sigue; sin él, la frase es el aviso */
  boton?: { texto: string; onClick: () => void }
  /** Versión más baja, para una pestaña vacía dentro de una sección con datos */
  corta?: boolean
  children?: React.ReactNode
}) {
  return (
    <div className={cn('rounded-2xl border border-dashed border-gray-300 px-4 text-center', corta ? 'py-10' : 'py-16')}>
      <p className={cn('mb-3 text-gray-300', corta ? 'text-4xl' : 'text-5xl')}><Ic n={icono} /></p>
      <p className={cn('font-semibold text-gray-700', corta ? 'text-lg' : 'text-xl')}>{titulo}</p>
      {frase && <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{frase}</p>}
      {boton && (
        <button type="button" onClick={boton.onClick}
          className="mt-5 inline-flex h-12 items-center gap-1.5 rounded-lg bg-green-700 px-8 text-base font-medium text-white transition-colors hover:bg-green-800">
          <Ic n="mas" className="size-4" /> {boton.texto}
        </button>
      )}
      {children}
    </div>
  )
}
