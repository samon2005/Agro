import { CATEGORIAS_FASE } from '@/lib/programaAlimento'

/** Lo que la IA lee del documento, tal como viene escrito (con su unidad) */
export interface FaseLeida {
  nombre: string | null
  tipo: string | null
  desde_semana: number | null
  hasta_semana: number | null
  consumo_min: number | null
  consumo_max: number | null
  consumo_unidad: 'g_ave_dia' | 'kg_1000_aves_dia' | 'lb_100_aves_dia' | 'otra' | null
  peso_ave_min: number | null
  peso_ave_max: number | null
  peso_cambio: number | null
  peso_unidad: 'g' | 'kg' | 'lb' | null
  postura_min_pct: number | null
  puntos_bajo_pico: number | null
  nota: string | null
}
export interface GuiaLeida { linea: string | null; fases: FaseLeida[] }

/** Una fase del documento lista para el editor: textos, y vacío lo que no se encontró */
export interface FaseDocumento {
  nombre: string; categoria: string; desde: string; hasta: string; gramos: string; pesoAve: string
  peso: string; posturaMin: string; bajoPico: string; notas: string
}

/** 1 libra por 100 aves al día = 4,536 g por ave; 1 kg por 1.000 aves = 1 g por ave */
const A_GRAMOS_AVE = { g_ave_dia: 1, kg_1000_aves_dia: 1, lb_100_aves_dia: 4.53592 } as const
const A_GRAMOS = { g: 1, kg: 1000, lb: 453.592 } as const
const UNIDAD_CONSUMO: Record<string, string> = { kg_1000_aves_dia: 'kg por 1.000 aves', lb_100_aves_dia: 'libras por 100 aves' }

const valido = (v: number | null): v is number => v != null && Number.isFinite(v) && v >= 0
const red = (v: number) => Math.round(v * 10) / 10
const txt = (v: number | null) => (valido(v) ? String(red(v)) : '')
const semana = (v: number | null) => (valido(v) ? String(Math.min(120, Math.max(1, Math.round(v)))) : '')
const co = (v: number) => v.toLocaleString('es-CO', { maximumFractionDigits: 1 })

/** El número de un rango es su punto medio; el rango queda escrito en la nota */
function delRango(min: number | null, max: number | null, factor: number) {
  const vs = [min, max].filter(valido).map(v => v * factor)
  if (vs.length === 0) return { valor: '', rango: null }
  const a = Math.min(...vs), b = Math.max(...vs)
  return { valor: String(red((a + b) / 2)), rango: red(a) !== red(b) ? `${co(a)} a ${co(b)}` : null }
}

/**
 * CB-163: pasa lo leído a las casillas de la app. Las unidades distintas se convierten y queda dicho en la
 * nota; una unidad que no se conoce deja la casilla vacía, para que la persona la complete.
 */
export function faseDeDocumento(f: FaseLeida): FaseDocumento {
  const notas = [f.nota?.trim()].filter((x): x is string => !!x)
  const uc = f.consumo_unidad
  const hayConsumo = valido(f.consumo_min) || valido(f.consumo_max)
  let gramos = ''
  if (hayConsumo && uc && uc !== 'otra') {
    const r = delRango(f.consumo_min, f.consumo_max, A_GRAMOS_AVE[uc])
    gramos = r.valor
    if (r.rango) notas.push(`El documento da de ${r.rango} g por ave al día: quedó el promedio.`)
    if (UNIDAD_CONSUMO[uc]) notas.push(`Consumo convertido de ${UNIDAD_CONSUMO[uc]} a gramos por ave.`)
  } else if (hayConsumo) notas.push(`El documento dice ${co((f.consumo_min ?? f.consumo_max)!)} de consumo en una unidad que no se reconoció: revísalo.`)

  const hayPeso = valido(f.peso_ave_min) || valido(f.peso_ave_max) || valido(f.peso_cambio)
  let pesoAve = '', peso = ''
  if (f.peso_unidad) {
    const k = A_GRAMOS[f.peso_unidad]
    const r = delRango(f.peso_ave_min, f.peso_ave_max, k)
    pesoAve = r.valor
    if (r.rango) notas.push(`El documento da un peso de ${r.rango} g: quedó el promedio.`)
    peso = txt(valido(f.peso_cambio) ? f.peso_cambio * k : null)
    if (hayPeso && f.peso_unidad === 'lb') notas.push('Peso convertido de libras a gramos.')
  }
  const categoria = CATEGORIAS_FASE.some(c => c.v === f.tipo) ? f.tipo! : ''
  return {
    nombre: f.nombre?.trim() ?? '', categoria, desde: semana(f.desde_semana), hasta: semana(f.hasta_semana), gramos, pesoAve, peso,
    posturaMin: valido(f.postura_min_pct) && f.postura_min_pct <= 100 ? txt(f.postura_min_pct) : '', bajoPico: txt(f.puntos_bajo_pico),
    notas: notas.join('\n'),
  }
}

/** El documento más grande que se puede subir (el servidor no recibe más por pedido) */
export const MAX_DOCUMENTO = 4 * 1024 * 1024
export const TIPOS_DOCUMENTO = '.pdf,.xlsx,image/jpeg,image/png,image/webp'

/** Una foto del celular se achica antes de subirla: se lee igual y pesa menos */
async function achicarFoto(foto: File): Promise<Blob> {
  const img = await createImageBitmap(foto)
  const k = Math.min(1, 2400 / Math.max(img.width, img.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(img.width * k); lienzo.height = Math.round(img.height * k)
  lienzo.getContext('2d')!.drawImage(img, 0, 0, lienzo.width, lienzo.height)
  return new Promise((si, no) => lienzo.toBlob(b => (b ? si(b) : no(new Error('foto'))), 'image/jpeg', 0.88))
}

const NO_SE_LEE = 'No se pudo leer el documento. Prueba con otro archivo más claro o llena las fases a mano.'

/** Sube el documento y devuelve las guías que trae (una por línea genética), o el aviso para mostrar */
export async function leerDocumento(fincaId: string, archivo: File): Promise<{ guias: GuiaLeida[] } | { error: string }> {
  const datos = new FormData()
  datos.set('finca', fincaId)
  try {
    if (/\.xlsx$/i.test(archivo.name)) {
      const { default: leerExcel } = await import('read-excel-file/browser')
      const hojas = (await leerExcel(archivo)) as unknown as { sheet: string; data: unknown[][] }[]
      const texto = hojas.map(h => `Hoja: ${h.sheet}\n${h.data.map(fila => fila.map(c => (c instanceof Date ? c.toISOString().slice(0, 10) : c ?? '')).join(' | ')).join('\n')}`).join('\n\n')
      if (!texto.trim()) return { error: NO_SE_LEE }
      if (texto.length > 400_000) return { error: 'El Excel es muy grande: deja solo la hoja de la guía y súbelo otra vez.' }
      datos.set('texto', texto)
    } else if (archivo.type.startsWith('image/')) {
      datos.set('archivo', await achicarFoto(archivo), 'foto.jpg')
    } else if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) {
      if (archivo.size > MAX_DOCUMENTO) return { error: 'El PDF pesa más de 4 MB: sube solo las páginas de la guía, o una foto.' }
      datos.set('archivo', archivo)
    } else return { error: 'Ese tipo de archivo no se puede leer. Sube un PDF, una foto o un Excel (.xlsx).' }
  } catch {
    return { error: NO_SE_LEE }
  }
  try {
    const r = await fetch('/api/guia-documento', { method: 'POST', body: datos })
    const j = (await r.json()) as { guias?: GuiaLeida[]; error?: string }
    if (j.error || !j.guias) return { error: j.error ?? NO_SE_LEE }
    return { guias: j.guias }
  } catch {
    return { error: 'No se pudo leer el documento: revisa la conexión e intenta otra vez, o llena las fases a mano.' }
  }
}
