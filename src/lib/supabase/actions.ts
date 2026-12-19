'use server'

import { createClient } from './server'
import { createAdminClient } from './admin'
import { revalidatePath } from 'next/cache'
import { dbGenerico } from '@/lib/especiesConfig'
import { errorFechasContrato } from '@/lib/desempeno'
import { ROLES_ASIGNABLES, type RolFinca, type Seccion } from '@/lib/roles'

/**
 * En producción Next.js esconde el texto de los errores lanzados en el servidor
 * ("An error occurred in the Server Components render"), así que se devuelve el
 * error como dato para que la pantalla diga qué pasó.
 */
export async function registrarCuenta(formData: FormData): Promise<{ error?: string }> {
  const fullName = formData.get('full_name') as string
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!fullName?.trim() || !email?.trim() || !password) return { error: 'Nombre, correo y contraseña son requeridos' }
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres' }

  const admin = createAdminClient()
  const { error } = await admin.auth.admin.createUser({
    email: email.trim(),
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName.trim() },
  })

  if (error) {
    if (error.message.toLowerCase().includes('already been registered') || error.code === 'email_exists')
      return { error: 'Ya existe una cuenta con ese correo. Entra por "Iniciar sesión" con su contraseña; si la finca te dio un código, escríbelo adentro.' }
    return { error: error.message }
  }
  return {}
}

export async function getFincas() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('fincas')
    .select('*')
    .order('created_at', { ascending: true })

  return data ?? []
}

export async function crearFinca(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const tipoProduccion = formData.getAll('tipo_produccion') as string[]

  const { error } = await supabase.from('fincas').insert({
    nombre: formData.get('nombre') as string,
    municipio: formData.get('municipio') as string,
    departamento: formData.get('departamento') as string,
    hectareas: formData.get('hectareas') ? Number(formData.get('hectareas')) : null,
    tipo_produccion: tipoProduccion.length > 0 ? tipoProduccion : null,
    propietario_id: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard')
}

export async function getEspecies() {
  const supabase = await createClient()
  const { data } = await supabase.from('especies').select('*').order('nombre')
  return data ?? []
}

export async function getRazasByEspecie(especieId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('razas')
    .select('*')
    .eq('especie_id', especieId)
    .order('nombre')
  return data ?? []
}

export async function getAnimales(fincaId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('animales')
    .select(`*, especies(nombre), razas(nombre)`)
    .eq('finca_id', fincaId)
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function registrarAnimal(formData: FormData, fincaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { error } = await supabase.from('animales').insert({
    finca_id: fincaId,
    especie_id: formData.get('especie_id') as string || null,
    raza_id: formData.get('raza_id') as string || null,
    numero_arete: formData.get('numero_arete') as string || null,
    nombre: formData.get('nombre') as string || null,
    sexo: formData.get('sexo') as string || null,
    fecha_nacimiento: formData.get('fecha_nacimiento') as string || null,
    peso_actual: formData.get('peso_actual') ? Number(formData.get('peso_actual')) : null,
    estado: 'activo',
  })

  if (error) throw new Error(error.message)
  revalidatePath('/animales')
}

export async function getInventario(fincaId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('inventario')
    .select(`*, inventario_categorias(nombre, color)`)
    .eq('finca_id', fincaId)
    .order('nombre')
  return data ?? []
}

export async function getCategorias(fincaId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('inventario_categorias')
    .select('*')
    .eq('finca_id', fincaId)
    .order('nombre')
  return data ?? []
}

export async function registrarItemInventario(formData: FormData, fincaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { error } = await supabase.from('inventario').insert({
    finca_id: fincaId,
    categoria_id: formData.get('categoria_id') as string || null,
    nombre: formData.get('nombre') as string,
    descripcion: formData.get('descripcion') as string || null,
    unidad_medida: formData.get('unidad_medida') as string || null,
    cantidad_actual: Number(formData.get('cantidad_actual') ?? 0),
    cantidad_minima: Number(formData.get('cantidad_minima') ?? 0),
    precio_unitario: formData.get('precio_unitario') ? Number(formData.get('precio_unitario')) : null,
    proveedor: formData.get('proveedor') as string || null,
    fecha_vencimiento: formData.get('fecha_vencimiento') as string || null,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/inventario')
}

function generarPasswordTemporal() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let pass = ''
  const azar = crypto.getRandomValues(new Uint32Array(10))
  for (let i = 0; i < 10; i++) pass += alfabeto[azar[i] % alfabeto.length]
  return pass
}

export type ResultadoInvitar =
  | { error: string }
  | { email: string; password: string | null; yaTeniaCuenta: boolean }

export async function invitarOperario(formData: FormData, fincaId: string): Promise<ResultadoInvitar> {
  try { await verificarPropietario(fincaId) } catch { return { error: 'Solo el administrador de la finca puede agregar personas' } }

  const fullName = formData.get('full_name') as string
  const email = (formData.get('email') as string)?.trim()
  const pagoMonto = formData.get('pago_monto') as string
  const pagoPeriodo = formData.get('pago_periodo') as string
  const tipoContrato = (formData.get('tipo_contrato') as string) || null
  // CB-22: el contrato a término fijo lleva la fecha en que termina
  const fechaFin = tipoContrato === 'fijo' ? ((formData.get('fecha_fin_contrato') as string) || null) : null
  // CB-61 y CB-89: la fecha en que empieza a trabajar, en todos los contratos
  const fechaInicio = (formData.get('fecha_inicio_contrato') as string) || null
  const errorFechas = errorFechasContrato(tipoContrato, fechaInicio, fechaFin)
  if (errorFechas) return { error: errorFechas }
  // CB-11: el rol o una categoría propia de la finca ("cat:<id>"), que es Operario
  const rolElegido = (formData.get('rol') as string) || 'operario'
  const categoriaId = rolElegido.startsWith('cat:') ? rolElegido.slice(4) : null
  const rolPedido = categoriaId ? 'operario' : rolElegido
  if (!ROLES_ASIGNABLES.some(r => r.v === rolPedido)) return { error: 'Rol no válido' }
  if (!fullName?.trim() || !email) return { error: 'Nombre y correo son requeridos' }

  const admin = createAdminClient()
  if (categoriaId) {
    const { data: cat } = await dbGenerico(admin).from('categorias_finca').select('id').eq('id', categoriaId).eq('finca_id', fincaId).maybeSingle()
    if (!cat) return { error: 'Esa categoría no es de esta finca' }
  }
  let password: string | null = generarPasswordTemporal()
  let operarioId: string
  let yaTeniaCuenta = false

  const { data: nuevoUsuario, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName.trim() },
    // Al entrar la primera vez se le pide cambiarla (lo revisa src/proxy.ts)
    app_metadata: { debe_cambiar_password: true },
  })
  if (createError) {
    const existe = createError.message.toLowerCase().includes('already been registered') || createError.code === 'email_exists'
    if (!existe) return { error: createError.message }
    // Ya tenía cuenta: se agrega a la finca con su contraseña de siempre
    const { data: lista } = await admin.auth.admin.listUsers({ perPage: 1000 })
    const usuario = lista?.users.find(u => u.email?.toLowerCase() === email.toLowerCase())
    if (!usuario) return { error: 'Ya existe una cuenta con ese correo, pero no se encontró' }
    const { data: miembro } = await admin.from('finca_miembros').select('rol')
      .eq('finca_id', fincaId).eq('perfil_id', usuario.id).maybeSingle()
    if (miembro) return { error: 'Esa persona ya está en la finca. Puede entrar por "Iniciar sesión" con su contraseña.' }
    operarioId = usuario.id
    password = null
    yaTeniaCuenta = true
  } else {
    operarioId = nuevoUsuario.user.id
  }

  const { error: profileError } = await admin
    .from('profiles')
    .update({
      ...(yaTeniaCuenta ? {} : { rol: 'trabajador' }),
      pago_monto: pagoMonto ? Number(pagoMonto) : null,
      pago_periodo: pagoPeriodo || null,
      tipo_contrato: tipoContrato,
      fecha_inicio_contrato: fechaInicio,
      fecha_fin_contrato: fechaFin,
    })
    .eq('id', operarioId)
  if (profileError) return { error: profileError.message }

  const { error: miembroError } = await admin
    .from('finca_miembros')
    .insert({ finca_id: fincaId, perfil_id: operarioId, rol: rolPedido, ...(categoriaId ? { categoria_id: categoriaId } : {}) })
  if (miembroError) return { error: miembroError.message }

  // El administrador la puede volver a ver en Operarios hasta que la cambie
  if (password) {
    await admin.from('contrasenas_temporales')
      .upsert({ finca_id: fincaId, perfil_id: operarioId, contrasena: password, creada_en: new Date().toISOString() })
  }

  revalidatePath('/operarios')
  return { email, password, yaTeniaCuenta }
}

export async function actualizarOperario(fincaId: string, operarioId: string, datos: { cargo: string; pagoMonto: string; pagoPeriodo: string; tipoContrato?: string; fechaInicioContrato?: string; fechaFinContrato?: string }) {
  await verificarNomina(fincaId)
  const admin = createAdminClient()
  await verificarOperarioDeFinca(admin, fincaId, operarioId)
  const errorFechas = errorFechasContrato(datos.tipoContrato ?? null, datos.fechaInicioContrato ?? null, datos.fechaFinContrato ?? null)
  if (errorFechas) throw new Error(errorFechas)
  const { error } = await admin
    .from('profiles')
    .update({
      cargo: datos.cargo.trim() || null,
      pago_monto: datos.pagoMonto ? Number(datos.pagoMonto) : null,
      pago_periodo: datos.pagoPeriodo || null,
      ...(datos.tipoContrato !== undefined ? {
        tipo_contrato: datos.tipoContrato || null,
        // CB-89: el inicio del trabajo va en todos; CB-22: el fin, solo en término fijo
        fecha_inicio_contrato: datos.fechaInicioContrato || null,
        fecha_fin_contrato: datos.tipoContrato === 'fijo' ? (datos.fechaFinContrato || null) : null,
      } : {}),
    })
    .eq('id', operarioId)
  if (error) throw new Error(error.message)
  revalidatePath('/operarios')
}

/** Contabilidad y nómina también ve el equipo y anota el contrato y el pago */
async function verificarNomina(fincaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: rol } = await dbGenerico(supabase).rpc('rol_en_finca', { finca: fincaId })
  // Si el administrador le marcó las secciones a la persona, mandan esas
  const { data: mio } = await dbGenerico(supabase).from('finca_miembros').select('secciones').eq('finca_id', fincaId).eq('perfil_id', user.id).maybeSingle()
  const marcadas = (mio as { secciones: string[] | null } | null)?.secciones
  const esAdminFinca = ['propietario', 'administrador'].includes(String(rol))
  if (esAdminFinca) return
  if (marcadas ? !marcadas.includes('nomina') : !['contador', 'asesor'].includes(String(rol))) throw new Error('No autorizado')
}

async function verificarPropietario(fincaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  // Propietario o administrador de la finca (lo decide la base; migración 085)
  const { data: esAdminFinca } = await dbGenerico(supabase).rpc('es_administrador_finca', { finca: fincaId })
  if (esAdminFinca !== true) throw new Error('No autorizado')
}

/**
 * El operario que se va a cambiar tiene que ser del equipo de esa finca (no su
 * propietario): si no,
 * el dueño de una finca podría tocar el perfil de cualquier usuario con su id
 * (la clave de administrador se salta las reglas de la base).
 */
async function verificarOperarioDeFinca(admin: ReturnType<typeof createAdminClient>, fincaId: string, operarioId: string) {
  const { data } = await admin
    .from('finca_miembros')
    .select('rol')
    .eq('finca_id', fincaId)
    .eq('perfil_id', operarioId)
    .maybeSingle()
  if (!data || data.rol === 'propietario') throw new Error('No autorizado')
}

export async function getOperarios(fincaId: string) {
  await verificarNomina(fincaId)
  const admin = createAdminClient()
  const { data: miembros } = await admin
    .from('finca_miembros')
    .select('perfil_id, rol, categoria_id, secciones, entro_en')
    .eq('finca_id', fincaId)
    .neq('rol', 'propietario')

  const ids = (miembros ?? []).map(m => m.perfil_id)
  const rolById = new Map((miembros ?? []).map(m => [m.perfil_id, m.rol as RolFinca]))
  const categoriaById = new Map((miembros ?? []).map(m => [m.perfil_id, m.categoria_id ?? null]))
  if (ids.length === 0) return []

  const { data: perfiles } = await admin
    .from('profiles')
    .select('id, full_name, cargo, activo, pago_monto, pago_periodo, tipo_contrato, fecha_inicio_contrato, fecha_fin_contrato')
    .in('id', ids)

  const { data: authUsers } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const emailById = new Map(authUsers.users.map(u => [u.id, u.email]))

  // La contraseña temporal solo va para el administrador de la finca
  const supabase = await createClient()
  const { data: esAdmin } = await dbGenerico(supabase).rpc('es_administrador_finca', { finca: fincaId })
  const temporales = new Map<string, string>()
  if (esAdmin === true) {
    const { data: t } = await admin.from('contrasenas_temporales').select('perfil_id, contrasena').eq('finca_id', fincaId)
    for (const x of t ?? []) temporales.set(x.perfil_id, x.contrasena)
  }

  return (perfiles ?? []).map(p => ({
    ...p,
    email: emailById.get(p.id) ?? null,
    rol: rolById.get(p.id) ?? 'operario',
    categoria_id: categoriaById.get(p.id) ?? null,
    secciones: ((miembros ?? []).find(m => m.perfil_id === p.id)?.secciones ?? null) as Seccion[] | null,
    entro_en: (miembros ?? []).find(m => m.perfil_id === p.id)?.entro_en ?? null,
    contrasena_temporal: temporales.get(p.id) ?? null,
  }))
}

/** El administrador le da una contraseña temporal nueva a alguien del equipo */
export async function nuevaContrasenaTemporal(fincaId: string, operarioId: string): Promise<{ error?: string; contrasena?: string }> {
  try { await verificarPropietario(fincaId) } catch { return { error: 'Solo el administrador de la finca puede hacerlo' } }
  const admin = createAdminClient()
  try { await verificarOperarioDeFinca(admin, fincaId, operarioId) } catch { return { error: 'Esa persona no es del equipo de esta finca' } }
  const contrasena = generarPasswordTemporal()
  const { error } = await admin.auth.admin.updateUserById(operarioId, {
    password: contrasena,
    app_metadata: { debe_cambiar_password: true },
  })
  if (error) return { error: error.message }
  await admin.from('contrasenas_temporales')
    .upsert({ finca_id: fincaId, perfil_id: operarioId, contrasena, creada_en: new Date().toISOString() })
  revalidatePath('/operarios')
  return { contrasena }
}

/** La persona pone su propia contraseña; la temporal se borra */
export async function cambiarContrasenaInicial(nueva: string): Promise<{ error?: string }> {
  if (!nueva || nueva.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Tu sesión se cerró. Vuelve a entrar.' }
  const admin = createAdminClient()
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    password: nueva,
    app_metadata: { debe_cambiar_password: false },
  })
  if (error) return { error: error.message }
  await admin.from('contrasenas_temporales').delete().eq('perfil_id', user.id)
  return {}
}

/** El administrador saca a alguien de la finca: deja de verla; su cuenta sigue */
/**
 * Eliminar a una persona del equipo (CB-08): solo el Dueño de la finca. Pierde el
 * acceso; lo que registró se queda con su nombre y sus tareas pendientes quedan
 * sin responsable. Su cuenta sigue (puede estar en otras fincas).
 */
export async function quitarDeFinca(fincaId: string, operarioId: string): Promise<{ error?: string; tareasSinResponsable?: number }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'No autenticado' }
  const admin = createAdminClient()
  const { data: finca } = await admin.from('fincas').select('propietario_id').eq('id', fincaId).single()
  if (!finca || finca.propietario_id !== user.id) return { error: 'Solo el Dueño de la finca puede eliminar personas del equipo' }
  try { await verificarOperarioDeFinca(admin, fincaId, operarioId) } catch { return { error: 'Esa persona no es del equipo de esta finca' } }
  await admin.from('contrasenas_temporales').delete().eq('finca_id', fincaId).eq('perfil_id', operarioId)
  const { data: tareas } = await admin.from('tareas_operarios').update({ operario_id: null })
    .eq('finca_id', fincaId).eq('operario_id', operarioId).neq('estado', 'completada').select('id')
  const { error } = await admin.from('finca_miembros').delete().eq('finca_id', fincaId).eq('perfil_id', operarioId)
  if (error) return { error: error.message }
  revalidatePath('/operarios')
  return { tareasSinResponsable: tareas?.length ?? 0 }
}

/** Cuántas tareas sin hacer tiene una persona (para avisar antes de eliminarla) */
export async function tareasPendientesDe(fincaId: string, operarioId: string): Promise<number> {
  try { await verificarPropietario(fincaId) } catch { return 0 }
  const admin = createAdminClient()
  const { count } = await admin.from('tareas_operarios').select('id', { count: 'exact', head: true })
    .eq('finca_id', fincaId).eq('operario_id', operarioId).neq('estado', 'completada')
  return count ?? 0
}

export async function actualizarEstadoOperario(fincaId: string, operarioId: string, activo: boolean) {
  await verificarPropietario(fincaId)
  const admin = createAdminClient()
  await verificarOperarioDeFinca(admin, fincaId, operarioId)
  const { error } = await admin.from('profiles').update({ activo }).eq('id', operarioId)
  if (error) throw new Error(error.message)
  revalidatePath('/operarios')
}

export async function registrarMovimiento(inventarioId: string, tipo: 'entrada' | 'salida' | 'ajuste', cantidad: number, motivo: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { error } = await supabase.from('movimientos_inventario').insert({
    inventario_id: inventarioId,
    tipo,
    cantidad,
    motivo,
    usuario_id: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/inventario')
}
