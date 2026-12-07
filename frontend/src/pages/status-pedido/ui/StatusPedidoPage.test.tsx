import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { criarPedido, atualizarStatusPedido } from '@/entities/pedido'
import { StatusPedidoPage } from '@/pages/status-pedido'
import { clearToken, setToken } from '@/shared/auth/authToken'
import { renderWithProviders } from '@/shared/test'

const renderAt = (id: string) => renderWithProviders(<StatusPedidoPage />, { route: `/pedido/${id}`, path: '/pedido/:id' })

describe('acompanhamento do pedido', () => {
  it('001/CA-06: a tela mostra o pedido criado no estágio "em produção"', async () => {
    const pedido = await criarPedido({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 2 }] })

    renderAt(pedido.id)

    expect(await screen.findByRole('heading', { name: 'Acompanhando seu pedido' })).toBeTruthy()
    expect(screen.getByText('Burger Monolito')).toBeTruthy()
    expect(screen.getByText('monitorando ao vivo')).toBeTruthy()
    expect(screen.getAllByText('Em produção').length).toBeGreaterThan(0)
  })

  it('001/CA-06: pedido inexistente mostra "Pedido não encontrado"', async () => {
    renderAt('nao-existe')

    expect(await screen.findByText('Pedido não encontrado')).toBeTruthy()
  })

  it('006/CA-05, CA-08: pedido servido mostra a observação com ícone oculto e a mensagem sem travessão nem emoji', async () => {
    const pedido = await criarPedido({
      mesaId: 't1',
      nomeCliente: 'Ana',
      itens: [{ pratoId: 'd4', quantidade: 1, observacao: 'sem cebola' }],
    })
    setToken('mock-kitchen-jwt') // the kitchen serves it
    await atualizarStatusPedido(pedido.id, 'Pronto')
    clearToken()

    renderAt(pedido.id)

    const done = await screen.findByText('Pedido servido. Deploy em produção concluído, bom apetite!')
    expect(done.textContent).not.toMatch(/—|\p{Extended_Pictographic}/u)
    expect(screen.getByText('sem cebola').querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})
