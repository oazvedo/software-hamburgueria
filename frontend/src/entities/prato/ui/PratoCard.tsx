import { AdicionarPratoButton } from '@/features/adicionar-prato'
import { CATEGORIA_META } from '@/entities/prato/model/categories'
import type { Prato } from '@/entities/prato/model/types'
import { formatCurrency } from '@/shared/lib/formatCurrency'

export function PratoCard({ prato }: { prato: Prato }) {
  const meta = CATEGORIA_META[prato.category]

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-muted-foreground/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-tight text-card-foreground">{prato.name}</h3>
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <span>{meta.icon}</span>
            {meta.short}
          </span>
        </div>
        <span className="shrink-0 font-mono text-sm font-semibold tracking-tight text-foreground">
          {formatCurrency(prato.price)}
        </span>
      </div>

      <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
        {prato.description}
      </p>

      <AdicionarPratoButton prato={prato} className="mt-3 w-full" />
    </article>
  )
}
