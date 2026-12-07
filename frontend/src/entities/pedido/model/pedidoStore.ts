import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ItemPedido, PratoDisponivel } from '@/entities/pedido/model/types'

/** Most units of one dish per order, as the server validates (spec 003, RN-01). */
export const QUANTIDADE_MAXIMA_ITEM = 20

interface OrderState {
  mesaId: string | null
  nomeCliente: string
  itens: ItemPedido[]
  setTable: (mesaId: string | null) => void
  setCustomerName: (nomeCliente: string) => void
  addDish: (prato: PratoDisponivel) => void
  removeDish: (pratoId: string) => void
  setQuantity: (pratoId: string, quantidade: number) => void
  setNotes: (pratoId: string, observacao: string) => void
  clear: () => void
}

interface ComandaSalva {
  mesaId: string | null
  nomeCliente: string
}

/** Lê a comanda salva antes da spec 027 (`tableId`, `customerName`) com os nomes novos. */
export function migrarComandaSalva(salvo: unknown, versao: number): ComandaSalva {
  const estado = (salvo ?? {}) as Record<string, unknown>
  if (versao >= 1) return { mesaId: (estado.mesaId as string | null) ?? null, nomeCliente: (estado.nomeCliente as string) ?? '' }
  return { mesaId: (estado.tableId as string | null) ?? null, nomeCliente: (estado.customerName as string) ?? '' }
}

export const usePedidoStore = create<OrderState>()(
  persist(
    (set) => ({
      mesaId: null,
      nomeCliente: '',
      itens: [],
      // A comanda belongs to a table, so switching tables drops the active
      // comanda name (the checkout modal then offers that table's own comandas).
      setTable: (mesaId) =>
        set((state) => (state.mesaId === mesaId ? { mesaId } : { mesaId, nomeCliente: '' })),
      setCustomerName: (nomeCliente) => set({ nomeCliente }),
      addDish: (prato) =>
        set((state) => {
          const existing = state.itens.find((i) => i.pratoId === prato.id)
          if (existing) {
            return {
              itens: state.itens.map((i) =>
                i.pratoId === prato.id ? { ...i, quantidade: Math.min(i.quantidade + 1, QUANTIDADE_MAXIMA_ITEM) } : i,
              ),
            }
          }
          return {
            itens: [
              ...state.itens,
              {
                pratoId: prato.id,
                nome: prato.nome,
                categoria: prato.categoria,
                preco: prato.preco,
                quantidade: 1,
                observacao: '',
              },
            ],
          }
        }),
      removeDish: (pratoId) =>
        set((state) => ({ itens: state.itens.filter((i) => i.pratoId !== pratoId) })),
      setQuantity: (pratoId, quantidade) =>
        set((state) => ({
          itens:
            quantidade <= 0
              ? state.itens.filter((i) => i.pratoId !== pratoId)
              : state.itens.map((i) =>
                  i.pratoId === pratoId ? { ...i, quantidade: Math.min(quantidade, QUANTIDADE_MAXIMA_ITEM) } : i,
                ),
        })),
      setNotes: (pratoId, observacao) =>
        set((state) => ({
          itens: state.itens.map((i) => (i.pratoId === pratoId ? { ...i, observacao } : i)),
        })),
      // Clears the cart items but keeps table + comanda name so the next order
      // stays on the same tab (they're part of the persisted session context).
      clear: () => set({ itens: [] }),
    }),
    {
      name: 'hamgueria-comanda',
      partialize: (state) => ({ nomeCliente: state.nomeCliente, mesaId: state.mesaId }),
      // Versão 1 (spec 027): os campos passaram para português. Quem já tinha a comanda salva continua nela (CA-06).
      version: 1,
      migrate: (salvo, versao) => migrarComandaSalva(salvo, versao),
    },
  ),
)
