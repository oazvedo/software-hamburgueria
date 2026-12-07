import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { cancelarPedido, atualizarPedido } from '@/entities/pedido'
import { problemMessage } from '@/shared/api/problem'
import { queryKeys } from '@/shared/api/queryKeys'

/** The customer's own changes to an order made on this device (spec 015). */
export function useAlterarProprioPedido(pedidoId: string) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.pedido(pedidoId) })

  const cancel = useMutation({
    mutationFn: () => cancelarPedido(pedidoId),
    onSuccess: () => {
      refresh()
      toast.success('Pedido cancelado. A cozinha não vai prepará-lo.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível cancelar o pedido.')),
  })

  const update = useMutation({
    mutationFn: (itens: Array<{ pratoId: string; quantidade: number; observacao?: string }>) => atualizarPedido(pedidoId, itens),
    onSuccess: () => {
      refresh()
      toast.success('Pedido alterado. A cozinha já recebeu a nova versão.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível alterar o pedido.')),
  })

  return { cancel, update }
}
