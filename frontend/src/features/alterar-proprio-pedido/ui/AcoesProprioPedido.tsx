import { useState } from 'react'
import { Pencil, X } from 'lucide-react'
import { QUANTIDADE_MAXIMA_ITEM, estaFinalizado, tokenDonoDe } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'
import { useAlterarProprioPedido } from '@/features/alterar-proprio-pedido/model/useAlterarProprioPedido'
import { QuantityStepper } from '@/shared/ui/molecules'
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/shadcn'

/**
 * Change or cancel an order (spec 015). Only on the device that created it (it holds the owner token, ADR 0030) and
 * while it is not served or cancelled; the API checks both again.
 */
export function AcoesProprioPedido({ pedido }: { pedido: PedidoResposta }) {
  const { cancel, update } = useAlterarProprioPedido(pedido.id)
  const [confirming, setConfirming] = useState(false)
  const [editing, setEditing] = useState(false)
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  if (!tokenDonoDe(pedido.id) || estaFinalizado(pedido.status)) return null

  const openEditor = () => {
    setQuantities(Object.fromEntries(pedido.itens.map((i) => [i.pratoId, i.quantidade])))
    setEditing(true)
  }
  const kept = pedido.itens.filter((i) => (quantities[i.pratoId] ?? 0) > 0)

  return (
    <>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={openEditor}>
          <Pencil />
          Alterar itens
        </Button>
        <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)}>
          <X />
          Cancelar pedido
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar este pedido?</DialogTitle>
            <DialogDescription>A cozinha deixa de prepará-lo. Não dá para desfazer.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Manter pedido
            </Button>
            <Button
              variant="destructive"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(undefined, { onSettled: () => setConfirming(false) })}
            >
              Cancelar pedido
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar itens</DialogTitle>
            <DialogDescription>Ajuste as quantidades. Zerar um item tira ele do pedido.</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-3" aria-label="Itens do pedido">
            {pedido.itens.map((item) => (
              <li key={item.pratoId} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-foreground">{item.nomePrato}</span>
                <QuantityStepper
                  size="md"
                  value={quantities[item.pratoId] ?? 0}
                  max={QUANTIDADE_MAXIMA_ITEM}
                  onChange={(n) => setQuantities((q) => ({ ...q, [item.pratoId]: Math.max(0, n) }))}
                  decreaseLabel={`Tirar um ${item.nomePrato}`}
                  increaseLabel={`Mais um ${item.nomePrato}`}
                />
              </li>
            ))}
          </ul>
          {kept.length === 0 && (
            <p role="alert" className="text-sm text-destructive">
              O pedido precisa de pelo menos um item. Para desistir de tudo, cancele o pedido.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(false)}>
              Voltar
            </Button>
            <Button
              disabled={kept.length === 0 || update.isPending}
              onClick={() =>
                update.mutate(
                  kept.map((i) => ({ pratoId: i.pratoId, quantidade: quantities[i.pratoId], observacao: i.observacao || undefined })),
                  { onSuccess: () => setEditing(false) },
                )
              }
            >
              Salvar alteração
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
