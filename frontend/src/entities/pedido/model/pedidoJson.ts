import type { CriarPedidoPayload, RascunhoPedido } from '@/entities/pedido/model/types'

// Builds the rich, human-readable JSON shown live in the order panel.
export function montarPedidoJson(draft: RascunhoPedido) {
  return {
    comanda: draft.nomeCliente || null,
    tableId: draft.mesaId,
    items: draft.itens.map((i) => ({
      dishId: i.pratoId,
      dish: i.nome,
      category: i.categoria,
      quantity: i.quantidade,
      unitPrice: i.preco,
      ...(i.observacao.trim() ? { obs: i.observacao.trim() } : {}),
    })),
    total: draft.itens.reduce((sum, i) => sum + i.preco * i.quantidade, 0),
  }
}

// Builds the minimal payload the backend expects (CreateOrderDto).
export function montarPedidoPayload(draft: RascunhoPedido): CriarPedidoPayload {
  if (!draft.mesaId) {
    throw new Error('Selecione uma mesa antes de enviar o pedido.')
  }
  if (!draft.nomeCliente.trim()) {
    throw new Error('Informe o nome da comanda antes de enviar o pedido.')
  }
  return {
    mesaId: draft.mesaId,
    nomeCliente: draft.nomeCliente.trim(),
    itens: draft.itens.map((i) => ({
      pratoId: i.pratoId,
      quantidade: i.quantidade,
      observacao: i.observacao.trim() || undefined,
    })),
  }
}
