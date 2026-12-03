'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cambiarContrasenaInicial } from '@/lib/supabase/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Ic } from '@/components/ui/icon'

/**
 * Quien entra con la contraseña temporal que le dio el administrador tiene que
 * poner la suya antes de usar la app (lo manda aquí src/proxy.ts).
 */
export default function CambiarContrasenaPage() {
  const router = useRouter()
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [loading, setLoading] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (nueva.length < 8) { toast.error('La contraseña debe tener al menos 8 caracteres'); return }
    if (nueva !== repetir) { toast.error('Las dos contraseñas no son iguales'); return }
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const r = await cambiarContrasenaInicial(nueva)
    if (r.error) { toast.error(r.error); setLoading(false); return }
    // Cambiar la contraseña cierra la sesión: se vuelve a entrar con la nueva
    if (user?.email) {
      const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: nueva })
      if (error) { toast.error('Tu contraseña quedó cambiada. Entra con la nueva.'); router.push('/login'); return }
    }
    toast.success('Listo, ya tienes tu propia contraseña')
    router.push('/dashboard')
    router.refresh()
  }

  async function salir() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="pagina-entra w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-green-700 text-white">
            <Ic n="hoja" className="size-4" strokeWidth={2} />
          </span>
          <span className="font-heading text-xl font-medium tracking-tight text-gray-900">AgroGestión</span>
        </div>

        <h2 className="font-heading text-3xl font-medium text-gray-900">Pon tu contraseña</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Entraste con una contraseña temporal. Escoge una tuya para seguir; la temporal deja de servir.
        </p>

        <form onSubmit={guardar} className="mt-8 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="nueva" className="text-sm font-medium text-gray-700">Contraseña nueva</label>
            <Input id="nueva" type="password" placeholder="Mínimo 8 caracteres" value={nueva} onChange={e => setNueva(e.target.value)} required minLength={8} autoComplete="new-password" className="h-10" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="repetir" className="text-sm font-medium text-gray-700">Repítela</label>
            <Input id="repetir" type="password" value={repetir} onChange={e => setRepetir(e.target.value)} required minLength={8} autoComplete="new-password" className="h-10" />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Guardando…' : 'Guardar y entrar'}
          </Button>
        </form>

        <button type="button" onClick={salir} className="mt-6 w-full text-center text-sm text-gray-500 underline-offset-4 hover:underline">
          Salir
        </button>
      </div>
    </main>
  )
}
