import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { PedidoCard } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido/api/pedidoApi'
import { renderWithProviders } from '@/shared/test'

const pedido: PedidoResposta = {
  id: 'abcdef12-0000-0000-0000-000000000000',
  mesaId: 't1',
  nomeMesa: 'Mesa 1',
  nomeCliente: 'Ana',
  itens: [{ pratoId: 'd4', nomePrato: 'Burger Monolito', preco: 30, quantidade: 2, observacao: 'sem cebola' }],
  status: 'Criado',
  comandaFechada: false,
  criadoEm: '2026-10-31T12:00:00Z',
  atualizadoEm: '2026-10-31T12:00:00Z',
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
