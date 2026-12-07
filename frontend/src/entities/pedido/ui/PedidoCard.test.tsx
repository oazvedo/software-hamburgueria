import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { PedidoCard } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido/api/pedidoApi'
import { renderWithProviders } from '@/shared/test'

const pedido: PedidoResposta = {
  id: 'abcdef12-0000-0000-0000-000000000000',
  tableId: 't1',
  tableName: 'Mesa 1',
  customerName: 'Ana',
  items: [{ dishId: 'd4', dishName: 'Burger Monolito', price: 30, quantity: 2, notes: 'sem cebola' }],
  status: 'Created',
  comandaClosed: false,
  createdAt: '2026-10-31T12:00:00Z',
  updatedAt: '2026-10-31T12:00:00Z',
} as PedidoResposta

describe('cartão do pedido', () => {
  it('006/CA-05: a observação vem com um ícone que o leitor de tela não anuncia', () => {
    renderWithProviders(<PedidoCard pedido={pedido} />)

    const note = screen.getByText('sem cebola')
    expect(note.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(note.textContent).toBe('sem cebola')
  })

  it('006/CA-06: o link diz "Ver detalhe", com ícone fora do leitor de tela e sem seta no texto', () => {
    renderWithProviders(<PedidoCard pedido={pedido} />)

    const link = screen.getByRole('link', { name: 'Ver detalhe' })
    expect(link.getAttribute('href')).toBe(`/pedido/${pedido.id}`)
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(link.textContent).not.toMatch(/[→↳]/)
  })
})
