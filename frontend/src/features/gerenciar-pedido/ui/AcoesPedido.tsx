import { Check, X } from 'lucide-react'
import type { PedidoResposta } from '@/entities/pedido'
import { useGerenciarPedido } from '@/features/gerenciar-pedido/model/useGerenciarPedido'
import { Button } from '@/shared/ui/shadcn'
import { cn } from '@/shared/lib/cn'

/** Finalizar / Cancelar for the kitchen, used by the queue and the per-table view. */
export function AcoesPedido({ pedido, className }: { pedido: PedidoResposta; className?: string }) {
  const { finish, cancel } = useGerenciarPedido()
  const busy =
    (finish.isPending && finish.variables === pedido.id) ||
    (cancel.isPending && cancel.variables === pedido.id)

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button size="sm" className="flex-1" disabled={busy} onClick={() => finish.mutate(pedido.id)}>
        <Check />
        Finalizar
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => cancel.mutate(pedido.id)}>
        <X />
        Cancelar
      </Button>
    </div>
  )
}
