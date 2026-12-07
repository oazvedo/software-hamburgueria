import { useQuery } from '@tanstack/react-query'
import { httpClient } from '@/shared/api/httpClient'
import { queryKeys } from '@/shared/api/queryKeys'
import { tokenDonoDe, salvarTokenDono } from '@/entities/pedido/model/tokensDono'
import type { CriarPedidoPayload, StatusPedido } from '@/entities/pedido/model/types'

export interface ItemPedidoResposta {
  pratoId: string
  nomePrato: string
  preco: number
  quantidade: number
  observacao: string
}

export interface PedidoResposta {
  id: string
  mesaId: string
  nomeMesa: string
  nomeCliente: string
  itens: ItemPedidoResposta[]
  status: StatusPedido
  comandaFechada: boolean
  criadoEm: string
  atualizadoEm: string
  /** Only in the response that creates the order (ADR 0030). */
  tokenDono?: string
}

export async function criarPedido(payload: CriarPedidoPayload): Promise<PedidoResposta> {
  const { data } = await httpClient.post<PedidoResposta>('/api/pedido', payload)
  if (data.tokenDono) salvarTokenDono(data.id, data.tokenDono)
  return data
}

export async function obterPedido(id: string): Promise<PedidoResposta> {
  const { data } = await httpClient.get<PedidoResposta>(`/api/pedido/${id}`)
  return data
}

export async function obterComanda(mesaId: string, cliente: string): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>('/api/pedido/comanda', {
    params: { mesaId, cliente },
  })
  return data
}

export async function listarPedidosDaMesa(mesaId: string): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>(`/api/pedido/mesa/${mesaId}`)
  return data
}

// --- Kitchen / admin (require the JWT attached by httpClient) ---

export async function listarTodosPedidos(): Promise<PedidoResposta[]> {
  const { data } = await httpClient.get<PedidoResposta[]>('/api/pedido')
  return data
}

export async function atualizarStatusPedido(id: string, status: StatusPedido): Promise<void> {
  await httpClient.patch(`/api/pedido/${id}/status`, JSON.stringify(status), {
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Replaces the items of an order this device created (spec 015); the API checks the owner token (ADR 0030). */
export async function atualizarPedido(id: string, itens: Array<{ pratoId: string; quantidade: number; observacao?: string }>): Promise<PedidoResposta> {
  const token = tokenDonoDe(id)
  const { data } = await httpClient.put<PedidoResposta>(`/api/pedido/${id}`, { itens }, token ? { headers: { 'X-Token-Pedido': token } } : undefined)
  return data
}

/** The kitchen's token goes by the client; a customer also sends the order's owner token (spec 012). */
export async function cancelarPedido(id: string): Promise<void> {
  const token = tokenDonoDe(id)
  await httpClient.patch(`/api/pedido/${id}/cancelar`, undefined, token ? { headers: { 'X-Token-Pedido': token } } : undefined)
}

export async function fecharComanda(mesaId: string, nomeCliente: string): Promise<void> {
  await httpClient.post('/api/pedido/comanda/fechar', { mesaId, nomeCliente })
}

/** A comanda is closed when it has orders and all of them are on the closed side. */
export function comandaEstaFechada(pedidos: PedidoResposta[]): boolean {
  return pedidos.length > 0 && pedidos.every((o) => o.comandaFechada)
}

const TERMINAL: StatusPedido[] = ['Pronto', 'Cancelado']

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
      const openNames = new Set(pedidos.filter((o) => !o.comandaFechada).map((o) => o.nomeCliente))
      return [...openNames].sort((a, b) => a.localeCompare(b))
    },
    enabled: Boolean(tableId) && enabled,
    staleTime: 0,
  })
}

export interface ComandaEsquecida {
  mesaId: string
  nomeMesa: string
  nomeCliente: string
  ultimoPedidoEm: string
  pedidos: number
}

/** Open comandas with no new order for `horas` (kitchen only, spec 025). Polled with the board. */
export function useComandasEsquecidas(horas = 6) {
  return useQuery({
    queryKey: [...queryKeys.comandasEsquecidas, horas],
    queryFn: async () => (await httpClient.get<ComandaEsquecida[]>('/api/pedido/comandas/esquecidas', { params: { horas } })).data,
    refetchInterval: 60_000,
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
