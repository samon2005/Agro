import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { dbGenerico } from '@/lib/especiesConfig'
import PanelEmpresa from '@/components/agro/empresa/PanelEmpresa'

export const metadata = { title: 'Equipo Engranja' }

/** El panel del equipo: solo entran las cuentas enlazadas en la base (migración 128) */
export default async function EmpresaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: esEquipo } = await dbGenerico(supabase).rpc('es_equipo_engranja')
  // Para quien no es del equipo la página no existe
  if (esEquipo !== true) notFound()
  return <PanelEmpresa />
}
