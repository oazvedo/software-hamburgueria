import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Prato } from '@/entities/prato/model/types'
import type { ItemPedido } from '@/entities/pedido/model/types'

/** Most units of one dish per order, as the server validates (spec 003, RN-01). */
export const QUANTIDADE_MAXIMA_ITEM = 20

interface EstadoPedido {
  tableId: string | null
  customerName: string
  items: ItemPedido[]
  setTable: (tableId: string | null) => void
  setCustomerName: (customerName: string) => void
  adicionarPrato: (prato: Prato) => void
  removerPrato: (dishId: string) => void
  setQuantity: (dishId: string, quantity: number) => void
  setNotes: (dishId: string, notes: string) => void
  clear: () => void
}

export const usePedidoStore = create<EstadoPedido>()(
  persist(
    (set) => ({
      tableId: null,
      customerName: '',
      items: [],
      // A comanda belongs to a table, so switching tables drops the active
      // comanda name (the checkout modal then offers that table's own comandas).
      setTable: (tableId) =>
        set((state) => (state.tableId === tableId ? { tableId } : { tableId, customerName: '' })),
      setCustomerName: (customerName) => set({ customerName }),
      adicionarPrato: (prato) =>
        set((state) => {
          const existing = state.items.find((i) => i.dishId === prato.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.dishId === prato.id ? { ...i, quantity: Math.min(i.quantity + 1, QUANTIDADE_MAXIMA_ITEM) } : i,
              ),
            }
          }
          return {
            items: [
              ...state.items,
              {
                dishId: prato.id,
                name: prato.name,
                category: prato.category,
                price: prato.price,
                quantity: 1,
                notes: '',
              },
            ],
          }
        }),
      removerPrato: (dishId) =>
        set((state) => ({ items: state.items.filter((i) => i.dishId !== dishId) })),
      setQuantity: (dishId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.dishId !== dishId)
              : state.items.map((i) =>
                  i.dishId === dishId ? { ...i, quantity: Math.min(quantity, QUANTIDADE_MAXIMA_ITEM) } : i,
                ),
        })),
      setNotes: (dishId, notes) =>
        set((state) => ({
          items: state.items.map((i) => (i.dishId === dishId ? { ...i, notes } : i)),
        })),
      // Clears the cart items but keeps table + comanda name so the next order
      // stays on the same tab (they're part of the persisted session context).
      clear: () => set({ items: [] }),
    }),
    {
      name: 'hamgueria-comanda',
      partialize: (state) => ({ customerName: state.customerName, tableId: state.tableId }),
    },
  ),
)
