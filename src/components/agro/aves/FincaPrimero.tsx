'use client'

import { Ic } from '@/components/ui/icon'
import { usePermisos } from '@/components/agro/RolProvider'

/**
 * Alimento en una finca de ponedoras sin ubicación o sin galpones (CB-62): no
 * abre hasta completar la información de la finca. Quien no puede ve a quién avisarle.
 */
export default function FincaPrimero({ faltaUbicacion, faltanGalpones, onEditarFinca }: { faltaUbicacion: boolean; faltanGalpones: boolean; onEditarFinca: () => void }) {
  const { configurarFinca } = usePermisos()
  const falta = faltaUbicacion && faltanGalpones ? 'la ubicación y al menos un galpón' : faltaUbicacion ? 'la ubicación' : 'al menos un galpón'
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-16 text-center">
      <p className="mb-3 text-5xl text-gray-300"><Ic n="ubicacion" /></p>
      <p className="text-xl font-semibold text-gray-700">Completa la información de la finca primero</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
        Falta {falta}. {configurarFinca ? 'Después registras el alimento.' : 'Avisa al Dueño o al Administrador para que lo registre.'}
      </p>
      {configurarFinca && (
        <button type="button" onClick={onEditarFinca} className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white transition-colors hover:bg-green-800">
          <Ic n="ajustes" className="size-4" /> Datos de la finca
        </button>
      )}
    </div>
  )
}
