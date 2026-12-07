import { useQuery } from '@tanstack/react-query'
import { httpClient } from '@/shared/api/httpClient'
import { queryKeys } from '@/shared/api/queryKeys'
import type { CriarPedidoPayload, StatusPedido } from '@/entities/pedido/model/types'

export interface ItemPedidoResposta {
  dishId: string
  dishName: string
  price: number
  quantity: number
  notes: string
}

export interface PedidoResposta {
  id: string
  tableId: string
  tableName: string
  customerName: string
  items: ItemPedidoResposta[]
  status: StatusPedido
  comandaClosed: boolean
  createdAt: string
  updatedAt: string
}

export async function criarPedido(payload: CriarPedidoPayload): Promise<PedidoResposta> {
  const { data } = await httpClient.post<PedidoResposta>('/api/order', payload)
  return data
}

export async function obterPedido(id: string): Promise<PedidoResposta> {
  const { data } = await httpClient.get<PedidoResposta>(`/api/order/${id}`)
  return data
}

export async function obterComanda(tableId: string, customer: string): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>('/api/order/comanda', {
    params: { tableId, customer },
  })
  return data
}

export async function listarPedidosDaMesa(tableId: string): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>(`/api/order/table/${tableId}`)
  return data
}

// --- Kitchen / admin (require the JWT attached by httpClient) ---

export async function listarTodosPedidos(): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>('/api/order')
  return data
}

export async function atualizarStatusPedido(id: string, status: StatusPedido): Promise<void> {
  await httpClient.patch(`/api/order/${id}/status`, JSON.stringify(status), {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function cancelarPedido(id: string): Promise<void> {
  await httpClient.patch(`/api/order/${id}/cancel`)
}

export async function fecharComanda(tableId: string, customerName: string): Promise<void> {
  await httpClient.post('/api/order/comanda/close', { tableId, customerName })
}

/** A comanda is closed when it has orders and all of them are on the closed side. */
export function comandaEstaFechada(pedidos: PedidoResposta[]): boolean {
  return pedidos.length > 0 && pedidos.every((o) => o.comandaClosed)
}

const TERMINAL: StatusPedido[] = ['Done', 'Cancelled']

function isTerminalStatus(status: StatusPedido | undefined): boolean {
  return Boolean(status && TERMINAL.includes(status))
}

/** Polls a single order while it is still in progress (stops once terminal). */
export function usePedido(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.pedido(id ?? ''),
    queryFn: () => obterPedido(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) => (isTerminalStatus(query.state.data?.status) ? false : 2000),
  })
}

function listRefetchInterval(list: PedidoResposta[] | undefined): number | false {
  if (!list || list.length === 0) return 2000
  return list.every((o) => isTerminalStatus(o.status)) ? false : 2000
}

/** Polls every order in a comanda; stops once all of them are terminal. */
export function useComanda(tableId: string | undefined, customer: string | undefined) {
  return useQuery({
    queryKey: queryKeys.comanda(tableId ?? '', customer ?? ''),
    queryFn: () => obterComanda(tableId as string, customer as string),
    enabled: Boolean(tableId && customer),
    refetchInterval: (query) => listRefetchInterval(query.state.data),
  })
}

/** Polls every order at a table (all comandas); stops once all are terminal. */
export function usePedidosMesa(tableId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.pedidosMesa(tableId ?? ''),
    queryFn: () => listarPedidosDaMesa(tableId as string),
    enabled: Boolean(tableId),
    refetchInterval: (query) => listRefetchInterval(query.state.data),
  })
}

/** Distinct OPEN comanda names at a table (for the checkout dropdown). */
export function useComandasMesa(tableId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.comandasMesa(tableId ?? ''),
    queryFn: async () => {
      const pedidos = await listarPedidosDaMesa(tableId as string)
      const openNames = new Set(pedidos.filter((o) => !o.comandaClosed).map((o) => o.customerName))
      return [...openNames].sort((a, b) => a.localeCompare(b))
    },
    enabled: Boolean(tableId) && enabled,
    staleTime: 0,
  })
}

/** Kitchen board: polls every order in the house (admin-only). */
export function useTodosPedidos(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.todosPedidos,
    queryFn: listarTodosPedidos,
    enabled,
    refetchInterval: 3000,
  })
}
