import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fecharComanda } from '@/entities/pedido'
import { problemMessage } from '@/shared/api/problem'
import { queryKeys } from '@/shared/api/queryKeys'

export function useFecharComanda() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tableId, customerName }: { tableId: string; customerName: string }) =>
      fecharComanda(tableId, customerName),
    onSuccess: (_data, { tableId, customerName }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comanda(tableId, customerName) })
      queryClient.invalidateQueries({ queryKey: queryKeys.pedidosMesa(tableId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.comandasMesa(tableId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.todosPedidos })
      queryClient.invalidateQueries({ queryKey: queryKeys.comandasEsquecidas })
      toast.success('Comanda fechada.')
    },
    onError: (error) => toast.error(problemMessage(error, 'Não foi possível fechar a comanda.')),
  })
}
