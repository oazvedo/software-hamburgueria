import type { ReactNode } from 'react'
import type { Prato } from '@/entities/prato/model/types'
import { DataText } from '@/shared/ui/atoms'
import { formatCurrency } from '@/shared/lib/formatCurrency'

/**
 * One dish of the menu: name and price on the first line, a two-line description, and the action the page passes in
 * (an entity does not import features, ADR 0011). No category chip: the card already sits under its category.
 */
export function PratoCard({ prato, action }: { prato: Prato; action?: ReactNode }) {
  return (
    <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-muted-foreground/30">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold leading-snug text-card-foreground">{prato.name}</h3>
        <DataText className="shrink-0 text-sm font-semibold text-foreground">{formatCurrency(prato.price)}</DataText>
      </div>
      <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">{prato.description}</p>
      {action && <div className="flex justify-end">{action}</div>}
    </article>
  )
}
