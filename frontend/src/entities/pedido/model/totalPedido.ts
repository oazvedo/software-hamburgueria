import type { PedidoResposta } from '@/entities/pedido/api/pedidoApi'

/** Sum of an order's line totals (price × quantity). */
export function totalPedido(pedido: PedidoResposta): number {
  return pedido.items.reduce((sum, it) => sum + it.price * it.quantity, 0)
}
