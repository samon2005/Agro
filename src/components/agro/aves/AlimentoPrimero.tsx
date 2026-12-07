import Link from 'next/link'
import { Ic } from '@/components/ui/icon'
import { usePermisos } from '@/components/agro/RolProvider'

/**
 * Galpones sin alimento en la finca (CB-63): no abre hasta registrar uno. Quien
 * no puede crear alimento ve a quién avisarle.
 */
export default function AlimentoPrimero() {
  const puede = usePermisos()
  const lleva = puede.manejarLotes && puede.ve('alimento')
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-16 text-center">
      <p className="mb-3 text-5xl text-gray-300"><Ic n="alimento" /></p>
      <p className="text-xl font-semibold text-gray-700">Registra alimento primero</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
        {lleva
          ? 'Los galpones se abren cuando la finca tiene al menos un alimento. Después registras las aves y lo que comen.'
          : 'La finca todavía no tiene alimento registrado. Avisa al Administrador o Zootecnista para que lo registre.'}
      </p>
      {lleva && (
        <Link href="/alimento" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white transition-colors hover:bg-green-800">
          <Ic n="alimento" className="size-4" /> Ir a Alimento
        </Link>
      )}
    </div>
  )
}
