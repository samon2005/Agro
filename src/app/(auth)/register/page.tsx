'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { registrarCuenta } from '@/lib/supabase/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Ic } from '@/components/ui/icon'
import MediaFinca from '@/components/agro/MediaFinca'
import { usarCodigoFinca } from '@/lib/codigoFinca'

export default function RegisterPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [codigo, setCodigo] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const data = new FormData()
      data.set('full_name', fullName)
      data.set('email', email)
      data.set('password', password)
      const reg = await registrarCuenta(data)
      if (reg.error) throw new Error(reg.error)

      const supabase = createClient()
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      if (loginError) throw loginError

      // Con código entra de una vez a la finca que lo invitó, con su rol
      if (codigo.trim()) {
        try {
          const r = await usarCodigoFinca(supabase, codigo)
          toast.success(`Entraste a ${r.fincaNombre}`)
        } catch (err) {
          toast.error(`La cuenta quedó creada, pero el código no sirvió: ${err instanceof Error ? err.message : ''} Puedes escribirlo de nuevo adentro.`)
        }
      }

      toast.success('¡Cuenta creada!')
      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al crear la cuenta')
    }
    setLoading(false)
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-green-950 p-12 text-green-50 lg:flex">
        <MediaFinca />
        <div className="relative z-10 flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-green-50/10 ring-1 ring-green-50/20">
            <Ic n="hoja" className="size-[18px]" strokeWidth={2} />
          </span>
          <span className="font-heading text-2xl font-medium tracking-tight">AgroGestión</span>
        </div>
        <div className="pagina-entra relative z-10 max-w-md">
          <h1 className="font-heading text-[2.75rem] leading-[1.05] font-medium tracking-tight text-white [text-shadow:0_2px_24px_rgb(0_0_0/35%)]">
            Empieza con una finca. Crece con las que vengan.
          </h1>
          <p className="mt-5 text-[0.9375rem] leading-relaxed text-green-100/80">
            Crea tu cuenta, registra tu primera finca y elige con qué especies trabajas.
            Lo demás lo vas llenando día a día.
          </p>
        </div>
        <p className="relative z-10 text-xs text-green-100/60">Hecho para fincas colombianas · video: Pexels</p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="pagina-entra w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-lg bg-green-700 text-white">
              <Ic n="hoja" className="size-4" strokeWidth={2} />
            </span>
            <span className="font-heading text-xl font-medium tracking-tight text-gray-900">AgroGestión</span>
          </div>

          <h2 className="font-heading text-3xl font-medium text-gray-900">Crear cuenta</h2>
          <p className="mt-1.5 text-sm text-gray-500">Toma un minuto. Después creas tu finca.</p>

          <form onSubmit={handleRegister} className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-sm font-medium text-gray-700">Nombre completo</label>
              <Input id="fullName" type="text" placeholder="Juan Pérez" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">Correo electrónico</label>
              <Input id="email" type="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-gray-700">Contraseña</label>
              <Input id="password" type="password" placeholder="Mínimo 8 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="codigo" className="text-sm font-medium text-gray-700">Código de la finca <span className="font-normal text-gray-400">(si te invitaron)</span></label>
              <Input id="codigo" type="text" placeholder="Ej: AVI-7K3P" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} autoComplete="off" className="h-10 font-mono tracking-wider" />
              <p className="text-xs text-gray-500">Te lo da el administrador de la finca. Si vas a crear tu propia finca, déjalo vacío.</p>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Creando cuenta…' : 'Crear cuenta'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" className="font-medium text-green-800 underline-offset-4 hover:underline">
              Ingresa
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
