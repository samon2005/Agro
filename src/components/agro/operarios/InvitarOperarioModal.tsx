'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { invitarOperario } from '@/lib/supabase/actions'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Ic } from '@/components/ui/icon'
import { PERIODOS_PAGO, CONTRATOS, errorFechasContrato } from '@/lib/desempeno'
import FechasContrato from './FechasContrato'
import { ROLES_ASIGNABLES } from '@/lib/roles'
import { OpcionesRol, NUEVA_CATEGORIA, idDeValor, type Categoria } from './CategoriasFinca'

const PERIODOS = PERIODOS_PAGO.map(p => ({ value: p.v, label: p.t }))

interface Props {
  open: boolean
  onClose: () => void
  fincaId: string
  onCreated: () => void
  categorias: Categoria[]
  onNuevaCategoria: () => void
}

export default function InvitarOperarioModal({ open, onClose, fincaId, onCreated, categorias, onNuevaCategoria }: Props) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ full_name: '', email: '', pago_monto: '', pago_periodo: 'mensual', rol: 'operario', tipo_contrato: '', fecha_inicio_contrato: '', fecha_fin_contrato: '' })
  const [credenciales, setCredenciales] = useState<{ email: string; password: string | null; yaTeniaCuenta: boolean } | null>(null)

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim() || !form.email.trim()) { toast.error('Nombre y correo son requeridos'); return }
    const errorFechas = errorFechasContrato(form.tipo_contrato, form.fecha_inicio_contrato, form.fecha_fin_contrato)
    if (errorFechas) { toast.error(errorFechas); return }

    setLoading(true)
    const data = new FormData()
    data.set('full_name', form.full_name)
    data.set('email', form.email)
    data.set('pago_monto', form.pago_monto)
    data.set('pago_periodo', form.pago_periodo)
    data.set('rol', form.rol)
    data.set('tipo_contrato', form.tipo_contrato)
    data.set('fecha_inicio_contrato', form.fecha_inicio_contrato)
    data.set('fecha_fin_contrato', form.fecha_fin_contrato)

    try {
      const result = await invitarOperario(data, fincaId)
      if ('error' in result) { toast.error(result.error); setLoading(false); return }
      setCredenciales(result)
      toast.success(result.yaTeniaCuenta ? 'Ya tenía cuenta: quedó en la finca' : 'Operario creado')
      onCreated()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al crear el operario')
    }
    setLoading(false)
  }

  function handleClose() {
    setForm({ full_name: '', email: '', pago_monto: '', pago_periodo: 'mensual', rol: 'operario', tipo_contrato: '', fecha_inicio_contrato: '', fecha_fin_contrato: '' })
    setCredenciales(null)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && handleClose()}>
      <DialogContent className="max-w-md">
        {credenciales ? (
          <>
            <DialogHeader>
              <DialogTitle><Ic n="listo" /> {credenciales.yaTeniaCuenta ? 'Quedó en la finca' : 'Operario creado'}</DialogTitle>
              <p className="text-sm text-gray-500">{credenciales.yaTeniaCuenta
                ? 'Esta persona ya tenía cuenta. Entra por "Iniciar sesión" con su correo y su contraseña de siempre.'
                : 'Comparte estas credenciales con la persona. También la ves en Equipo hasta que ponga la suya; al entrar la primera vez tendrá que cambiarla.'}</p>
            </DialogHeader>
            <div className="space-y-3 bg-green-50 border border-green-200 rounded-lg p-4">
              <div>
                <p className="text-xs text-green-700 font-medium">Correo</p>
                <p className="text-sm font-mono text-green-900">{credenciales.email}</p>
              </div>
              {credenciales.password && (
                <div>
                  <p className="text-xs text-green-700 font-medium">Contraseña temporal</p>
                  <p className="text-sm font-mono text-green-900">{credenciales.password}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button className="bg-green-700 hover:bg-green-800 text-white" onClick={handleClose}>Listo</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle><Ic n="operario" /> Agregar persona al equipo</DialogTitle>
              <p className="text-sm text-gray-500">Se crea su cuenta y entra a la finca con el rol que le des. Si prefieres que la persona cree su propia cuenta, dale un código.</p>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label>Nombre completo *</Label>
                <Input placeholder="Ej: Juan Pérez" value={form.full_name} onChange={e => set('full_name', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Correo *</Label>
                <Input type="email" placeholder="operario@correo.com" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Rol en la finca</Label>
                <select value={form.rol} onChange={e => e.target.value === NUEVA_CATEGORIA ? onNuevaCategoria() : set('rol', e.target.value)}
                  aria-label="Rol en la finca" className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                  <OpcionesRol categorias={categorias} conNueva />
                </select>
                <p className="text-xs text-gray-500">
                  {idDeValor(form.rol)
                    ? 'Categoría de la finca: ve solo sus pantallas y nunca la plata'
                    : ROLES_ASIGNABLES.find(r => r.v === form.rol)?.d}
                </p>
              </div>
              <div className="space-y-1">
                <Label>Tipo de contrato</Label>
                <select value={form.tipo_contrato} onChange={e => set('tipo_contrato', e.target.value)}
                  className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm">
                  <option value="">Sin anotar</option>
                  {CONTRATOS.map(c => <option key={c.v} value={c.v}>{c.t}</option>)}
                </select>
              </div>
              {form.tipo_contrato === 'fijo' && (
                <FechasContrato inicio={form.fecha_inicio_contrato} fin={form.fecha_fin_contrato}
                  onInicio={v => set('fecha_inicio_contrato', v)} onFin={v => set('fecha_fin_contrato', v)} />
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Pago</Label>
                  <CurrencyInput placeholder="Ej: 1200000" value={form.pago_monto} onValueChange={v => set('pago_monto', v)} />
                </div>
                <div className="space-y-1">
                  <Label>Periodicidad</Label>
                  <Select value={form.pago_periodo} onValueChange={v => set('pago_periodo', v ?? 'mensual')}>
                    <SelectTrigger><SelectValue>{(v: string) => PERIODOS.find(x => x.value === v)?.label ?? v}</SelectValue></SelectTrigger>
                    <SelectContent>{PERIODOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
                <Button type="submit" disabled={loading} className="bg-green-700 hover:bg-green-800 text-white">
                  {loading ? 'Creando...' : 'Agregar'}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
