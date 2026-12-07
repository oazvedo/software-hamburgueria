import type { PedidoResposta } from '@/entities/pedido/api/pedidoApi'

/** Sum of an order's line totals (price × quantity). */
export function totalPedido(pedido: PedidoResposta): number {
  return pedido.itens.reduce((sum, it) => sum + it.preco * it.quantidade, 0)
}
