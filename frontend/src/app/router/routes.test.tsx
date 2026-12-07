import { afterEach, describe, expect, it, vi } from 'vitest'
import { lazy, Suspense } from 'react'
import { render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { AppRoutes, ChunkErrorBoundary } from '@/app/router/routes'
import { criarPedido } from '@/entities/pedido'
import { createTestQueryClient, renderWithProviders } from '@/shared/test'

afterEach(() => vi.restoreAllMocks())

describe('rotas sob demanda (spec 021)', () => {
  it('021/CA-02: enquanto a tela baixa aparece o indicador, e depois a tela', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' })

    expect(screen.getByRole('status', { name: 'Carregando a página' })).toBeTruthy()
    expect(await screen.findByRole('link', { name: /Abrir cardápio/ })).toBeTruthy()
    expect(screen.queryByRole('status', { name: 'Carregando a página' })).toBeNull()
  })

  it('021/CA-02 (falha): se a tela não baixa, aparece o aviso com Recarregar em vez de tela em branco', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}) // React logs the caught error
    const reload = vi.fn()
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload })
    const Broken = lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module')))

    render(
      <ChunkErrorBoundary>
        <Suspense fallback={null}>
          <Broken />
        </Suspense>
      </ChunkErrorBoundary>,
    )

    expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível carregar esta tela.')
    await userEvent.click(screen.getByRole('button', { name: 'Recarregar' }))
    expect(reload).toHaveBeenCalled()
  })
})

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

describe('rotas de tela em português (spec 027)', () => {
  it('027/CA-05: link antigo de acompanhamento abre o mesmo pedido no endereço novo', async () => {
    const pedido = await criarPedido({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 1 }] })

    abrir(`/order/${pedido.id}`)

    expect(await screen.findByRole('heading', { name: 'Acompanhando seu pedido' })).toBeTruthy()
    expect(screen.getByTestId('endereco').textContent).toBe(`/pedido/${pedido.id}`)
  })

  it('027/CA-05 (falha): link antigo de pedido inexistente cai no endereço novo e avisa que não encontrou', async () => {
    abrir('/order/nao-existe')

    expect(await screen.findByText('Pedido não encontrado')).toBeTruthy()
    expect(screen.getByTestId('endereco').textContent).toBe('/pedido/nao-existe')
  })

  it('027/CA-05: o endereço antigo do cardápio leva ao novo', async () => {
    abrir('/menu')

    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
    expect(screen.getByTestId('endereco').textContent).toBe('/cardapio')
  })
})
