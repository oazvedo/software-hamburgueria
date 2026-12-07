import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { AppRoutes } from '@/app/router/routes'
import { criarPedido } from '@/entities/pedido'
import { createTestQueryClient } from '@/shared/test'

function Endereco() {
  return <output data-testid="endereco">{useLocation().pathname}</output>
}

function abrir(url: string) {
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <AppRoutes />
        <Endereco />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('rotas de tela', () => {
  it('007/CA-05: link antigo de acompanhamento abre o mesmo pedido no endereço novo', async () => {
    const pedido = await criarPedido({ tableId: 't1', customerName: 'Ana', items: [{ dishId: 'd4', quantity: 1 }] })

    abrir(`/order/${pedido.id}`)

    expect(await screen.findByRole('heading', { name: 'Acompanhando seu pedido' })).toBeTruthy()
    expect(screen.getByTestId('endereco').textContent).toBe(`/pedido/${pedido.id}`)
  })

  it('007/CA-05: link antigo de pedido inexistente cai no endereço novo e avisa que não encontrou', async () => {
    abrir('/order/nao-existe')

    expect(await screen.findByText('Pedido não encontrado')).toBeTruthy()
    expect(screen.getByTestId('endereco').textContent).toBe('/pedido/nao-existe')
  })

  it('007/CA-05: o endereço antigo do cardápio leva ao novo', () => {
    abrir('/menu')

    expect(screen.getByTestId('endereco').textContent).toBe('/cardapio')
  })
})
