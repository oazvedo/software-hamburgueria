import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { cancelarPedido, atualizarStatusPedido } from '@/entities/pedido'
import { problemMessage } from '@/shared/api/problem'
import { queryKeys } from '@/shared/api/queryKeys'

export function useGerenciarPedido() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.todosPedidos })

  const finish = useMutation({
    mutationFn: (id: string) => atualizarStatusPedido(id, 'Pronto'),
    onSuccess: () => {
      invalidate()
      toast.success('Pedido finalizado.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível finalizar o pedido.')),
  })

  const cancel = useMutation({
    mutationFn: (id: string) => cancelarPedido(id),
    onSuccess: () => {
      invalidate()
      toast.success('Pedido cancelado.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível cancelar o pedido.')),
  })

  return { finish, cancel }
}
