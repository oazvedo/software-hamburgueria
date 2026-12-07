import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fecharComanda } from '@/entities/pedido'
import { problemMessage } from '@/shared/api/problem'
import { queryKeys } from '@/shared/api/queryKeys'

export function useFecharComanda() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ mesaId, nomeCliente }: { mesaId: string; nomeCliente: string }) =>
      fecharComanda(mesaId, nomeCliente),
    onSuccess: (_data, { mesaId, nomeCliente }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comanda(mesaId, nomeCliente) })
      queryClient.invalidateQueries({ queryKey: queryKeys.pedidosMesa(mesaId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.comandasMesa(mesaId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.todosPedidos })
      queryClient.invalidateQueries({ queryKey: queryKeys.comandasEsquecidas })
      toast.success('Comanda fechada.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível fechar a comanda.')),
  })
}
