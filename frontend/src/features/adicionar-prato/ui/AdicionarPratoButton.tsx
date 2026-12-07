import { Check, Plus } from 'lucide-react'
import { usePedidoStore } from '@/entities/pedido'
import type { Prato } from '@/entities/prato'
import { Button } from '@/shared/ui/shadcn'

export function AdicionarPratoButton({ prato, className }: { prato: Prato; className?: string }) {
  const adicionarPrato = usePedidoStore((s) => s.adicionarPrato)
  const quantity = usePedidoStore((s) => s.items.find((i) => i.dishId === prato.id)?.quantity ?? 0)
  const noPedido = quantity > 0

  return (
    <Button
      size="sm"
      variant={noPedido ? 'secondary' : 'outline'}
      onClick={() => adicionarPrato(prato)}
      className={className}
    >
      {noPedido ? <Check /> : <Plus />}
      {noPedido ? `No pedido (${quantity})` : 'Adicionar'}
    </Button>
  )
}
