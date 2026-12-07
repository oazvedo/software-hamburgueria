import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { montarPedidoPayload, criarPedido, usePedidoStore } from '@/entities/pedido'
import { fieldErrors, problemMessage } from '@/shared/api/problem'

export function useEnviarPedido() {
  const clear = usePedidoStore((s) => s.clear)

  return useMutation({
    mutationFn: () => {
      const { mesaId: tableId, nomeCliente: customerName, itens: items } = usePedidoStore.getState()
      return criarPedido(montarPedidoPayload({ mesaId: tableId, nomeCliente: customerName, itens: items }))
    },
    onSuccess: () => {
      clear()
      toast.success('Pedido enviado com sucesso.')
    },
    onError: (error) => {
      // Field errors are shown next to each field by the checkout (spec 003, CA-11). The cart stays as it was.
      if (Object.keys(fieldErrors(error)).length > 0) return
      toast.error(problemMessage(error, 'Erro ao enviar o pedido.'))
    },
  })
}
