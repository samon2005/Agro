import { CATEGORIAS_ALIMENTO_AVES, colorDeTipo } from '@/lib/programaAlimento'

const ETIQUETA: Record<string, string> = Object.fromEntries(CATEGORIAS_ALIMENTO_AVES.map(c => [c.value, c.label]))

/** CB-127: el tipo de un alimento con su punto de color; el mismo tipo siempre se ve igual en toda la app */
export default function ChipTipoAlimento({ categoria, className = '' }: { categoria: string | null | undefined; className?: string }) {
  if (!categoria) return <span className="text-gray-400">—</span>
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-gray-600 ${className}`}>
      {/* El color del tipo va solo en el punto: toma el tono de las letras de su etiqueta */}
      <span aria-hidden className={`size-2 rounded-full bg-current ${colorDeTipo(categoria).chip.split(' ').filter(c => c.startsWith('text-')).join(' ')}`} />
      {ETIQUETA[categoria] ?? categoria}
    </span>
  )
}
