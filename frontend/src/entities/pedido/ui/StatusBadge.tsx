import { STATUS_META, estaFinalizado } from '@/entities/pedido/model/statusPedido'
import type { StatusTone } from '@/entities/pedido/model/statusPedido'
import type { StatusPedido } from '@/entities/pedido/model/types'
import { cn } from '@/shared/lib/cn'

const TONE_BADGE: Record<StatusTone, string> = {
  active: 'border-brand/40 bg-brand/10 text-brand',
  success: 'border-brand/40 bg-brand/10 text-brand',
  muted: 'border-border bg-secondary text-muted-foreground',
  destructive: 'border-destructive/40 bg-destructive/10 text-destructive',
}

export function StatusBadge({
  status,
  className,
}: {
  status: StatusPedido
  className?: string
}) {
  const meta = STATUS_META[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium',
        TONE_BADGE[meta.tone],
        className,
      )}
    >
      {!estaFinalizado(status) && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
      {meta.label}
    </span>
  )
}
