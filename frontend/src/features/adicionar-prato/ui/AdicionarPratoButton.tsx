import { Plus } from 'lucide-react'
import { QUANTIDADE_MAXIMA_ITEM, usePedidoStore } from '@/entities/pedido'
import type { Prato } from '@/entities/prato'
import { QuantityStepper } from '@/shared/ui/molecules'
import { Button } from '@/shared/ui/shadcn'

/** "Adicionar" while the dish is not in the cart; then a stepper right on the card (spec 008, RN-04). */
export function AdicionarPratoButton({ prato }: { prato: Prato }) {
  const addDish = usePedidoStore((s) => s.addDish)
  const setQuantity = usePedidoStore((s) => s.setQuantity)
  const quantity = usePedidoStore((s) => s.itens.find((i) => i.pratoId === prato.id)?.quantidade ?? 0)

  if (quantity === 0) {
    return (
      <Button size="sm" variant="outline" onClick={() => addDish(prato)}>
        <Plus />
        Adicionar
      </Button>
    )
  }
  return (
    <QuantityStepper
      size="md"
      value={quantity}
      max={QUANTIDADE_MAXIMA_ITEM}
      onChange={(n) => setQuantity(prato.id, n)}
      decreaseLabel={`Tirar um ${prato.nome}`}
      increaseLabel={`Mais um ${prato.nome}`}
    />
  )
}
