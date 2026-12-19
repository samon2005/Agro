'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

/** Para quien entra a /empresa con una cuenta que no es del equipo */
export default function SinAcceso({ correo }: { correo: string }) {
  const router = useRouter()

  async function cambiar() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="superficie w-full max-w-md rounded-3xl p-6 text-center">
        <h1 className="font-heading text-2xl font-bold text-tinta">Esta cuenta no tiene acceso</h1>
        <p className="mt-2 text-sm text-gray-600">Estás dentro con <span className="font-semibold break-all text-tinta">{correo}</span>. Esta página es solo para el equipo de Engranja.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={cambiar}>Cambiar de Cuenta</Button>
          <Button variant="outline" render={<Link href="/dashboard" />} nativeButton={false}>Ir a la App</Button>
        </div>
      </div>
    </div>
  )
}
