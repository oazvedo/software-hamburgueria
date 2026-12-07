import type { CategoriaPrato } from '@/shared/api/contracts'

// Mirrors the backend OrderStatus enum (serialized as string).
export type StatusPedido = 'Criado' | 'Rascunho' | 'Cancelado' | 'Pronto'

export interface ItemPedido {
  pratoId: string
  nome: string
  categoria: CategoriaPrato
  preco: number
  quantidade: number
  observacao: string
}

export interface RascunhoPedido {
  mesaId: string | null
  nomeCliente: string
  itens: ItemPedido[]
}

// Payload the backend expects (CreateOrderDto).
export interface CriarPedidoPayload {
  mesaId: string
  nomeCliente: string
  itens: Array<{ pratoId: string; quantidade: number; observacao?: string }>
}

/** What the cart needs to know about a dish; any dish of the menu fits (no import of entities/dish, ADR 0011). */
export interface PratoDisponivel {
  id: string
  nome: string
  preco: number
  categoria: CategoriaPrato
}
