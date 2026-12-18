import { CATEGORIAS_ALIMENTO_AVES, colorDeTipo } from '@/lib/programaAlimento'

const ETIQUETA: Record<string, string> = Object.fromEntries(CATEGORIAS_ALIMENTO_AVES.map(c => [c.value, c.label]))

/** CB-127: el tipo de un alimento con su color; el mismo tipo siempre se ve igual en toda la app */
export default function ChipTipoAlimento({ categoria, className = '' }: { categoria: string | null | undefined; className?: string }) {
  if (!categoria) return <span className="text-gray-400">—</span>
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorDeTipo(categoria).chip} ${className}`}>
      {ETIQUETA[categoria] ?? categoria}
    </span>
  )
}
