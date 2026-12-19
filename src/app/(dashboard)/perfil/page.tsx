'use client'

import { useFinca } from '@/components/agro/FincaProvider'
import MiPerfilOperario from '@/components/agro/operarios/MiPerfilOperario'

/** El perfil de quien está adentro: su progreso, su nómina, sus turnos y sus tareas */
export default function PerfilPage() {
  const { fincaActual } = useFinca()
  if (!fincaActual) return null
  return <MiPerfilOperario key={fincaActual.id} fincaId={fincaActual.id} />
}
