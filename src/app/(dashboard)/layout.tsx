import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BarraSuperior from '@/components/agro/BarraSuperior'
import FincaProvider from '@/components/agro/FincaProvider'
import RolProvider from '@/components/agro/RolProvider'
import PaginaEntra from '@/components/agro/PaginaEntra'
import ElegirEspecieFinca from '@/components/agro/ElegirEspecieFinca'
import GuardiaAdmin from '@/components/agro/admin/GuardiaAdmin'
import GuardiaSeccion from '@/components/agro/GuardiaSeccion'
import TablasEnTarjetas from '@/components/agro/TablasEnTarjetas'
import { dbGenerico } from '@/lib/especiesConfig'
import RegistroGuiadoProvider from '@/components/agro/registro/RegistroGuiadoProvider'
import RegistroGuiadoBarra from '@/components/agro/registro/RegistroGuiadoBarra'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('rol').eq('id', user.id).single()
  const rol = (profile?.rol ?? 'propietario') as 'admin' | 'propietario' | 'trabajador'
  // El administrador de fincas se marca en la base (tabla administradores), no en el perfil
  const { data: esAdmin } = await dbGenerico(supabase).rpc('es_admin')

  return (
    <RolProvider rol={rol} esAdmin={esAdmin === true}>
      <FincaProvider>
        <RegistroGuiadoProvider>
        <div className="flex h-screen flex-col bg-background">
          <BarraSuperior user={user} />
          <main className="min-h-0 flex-1 overflow-auto">
            {/* El contenido va centrado y a lo ancho, sin menú al lado */}
            <div className="mx-auto w-full max-w-[1240px]">
              {/* CB-71: el registro de la finca en pequeño mientras falte algún paso */}
              <RegistroGuiadoBarra />
              <PaginaEntra><GuardiaSeccion>{children}</GuardiaSeccion></PaginaEntra>
            </div>
          </main>
          {/* La finca sin especie elige la suya antes de seguir */}
          <ElegirEspecieFinca />
          <GuardiaAdmin />
          <TablasEnTarjetas />
        </div>
        </RegistroGuiadoProvider>
      </FincaProvider>
    </RolProvider>
  )
}
