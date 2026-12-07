import { comandaEstaFechada, estaFinalizado, totalPedido } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'

export interface ResumoComanda {
  nomeCliente: string
  pedidos: number
  inProduction: number
  total: number
  closed: boolean
  /** Epoch ms of the latest order: compared as numbers, since .NET timestamps vary in fraction length. */
  ultimoPedidoEm: number
}

/** One summary per comanda of a table: open ones first, then the most recently active (spec 007, RN-02). */
export function resumirComandas(pedidos: PedidoResposta[]): ResumoComanda[] {
  const byName = new Map<string, PedidoResposta[]>()
  for (const pedido of pedidos) byName.set(pedido.nomeCliente, [...(byName.get(pedido.nomeCliente) ?? []), pedido])

  return [...byName.entries()]
    .map(([nomeCliente, list]) => ({
      nomeCliente,
      pedidos: list.length,
      inProduction: list.filter((o) => !estaFinalizado(o.status)).length,
      total: list.reduce((sum, o) => sum + totalPedido(o), 0),
      closed: comandaEstaFechada(list),
      ultimoPedidoEm: Math.max(...list.map((o) => Date.parse(o.criadoEm))),
    }))
    .sort((a, b) => Number(a.closed) - Number(b.closed) || b.ultimoPedidoEm - a.ultimoPedidoEm)
}
