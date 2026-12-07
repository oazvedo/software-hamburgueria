import type { CategoriaPrato } from '@/shared/api/contracts'

// Mirrors the backend OrderStatus enum (serialized as string).
export type StatusPedido = 'Created' | 'Draft' | 'Cancelled' | 'Done'

export interface ItemPedido {
  dishId: string
  name: string
  category: CategoriaPrato
  price: number
  quantity: number
  notes: string
}

export interface RascunhoPedido {
  tableId: string | null
  customerName: string
  items: ItemPedido[]
}

// Payload the backend expects (CreateOrderDto).
export interface CriarPedidoPayload {
  tableId: string
  customerName: string
  items: Array<{ dishId: string; quantity: number; notes?: string }>
}

/** What the cart needs to know about a dish; any dish of the menu fits (no import of entities/dish, ADR 0011). */
export interface PratoDisponivel {
  id: string
  name: string
  price: number
  category: CategoriaPrato
}
