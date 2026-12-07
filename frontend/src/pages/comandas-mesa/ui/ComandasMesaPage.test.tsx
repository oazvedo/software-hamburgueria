import { beforeEach, describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { fecharComanda, criarPedido, usePedidoStore } from '@/entities/pedido'
import { ComandasMesaPage } from '@/pages/comandas-mesa'
import { AppRoutes } from '@/app/router/routes'
import { renderWithProviders } from '@/shared/test'
import { mockPratos } from '@/shared/mocks/data'
import { formatCurrency } from '@/shared/lib/formatCurrency'

const renderList = (route = '/comandas/t1') =>
  renderWithProviders(<ComandasMesaPage />, { route, path: '/comandas/:tableId' })

beforeEach(() => usePedidoStore.setState({ mesaId: null, nomeCliente: '', itens: [] }))

describe('comandas da mesa', () => {
  it('007/CA-02, CA-04: lista todas as comandas, abertas primeiro, com estado, pedidos e total', async () => {
    await criarPedido({ mesaId: 't1', nomeCliente: 'Caio', itens: [{ pratoId: 'd4', quantidade: 1 }] })
    await fecharComanda('t1', 'Caio')
    await criarPedido({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 1 }] })
    await criarPedido({ mesaId: 't1', nomeCliente: 'Bia', itens: [{ pratoId: 'd4', quantidade: 2 }] })

    renderList()

    const list = await screen.findByRole('list', { name: 'Comandas da mesa' })
    const rows = within(list).getAllByRole('link')
    expect(rows.map((r) => r.textContent?.match(/^(Ana|Bia|Caio)/)?.[0])).toEqual(['Bia', 'Ana', 'Caio'])
    expect(rows[2].textContent).toContain('Fechada')
    expect(rows[0].textContent).toContain('Aberta')
    expect(rows[0].getAttribute('href')).toBe('/comanda/t1/Bia')
    expect(screen.getByText('abertas', { exact: false }).textContent).toMatch(/3\s*comandas,\s*2\s*abertas/)

    // each row: orders, in production and total; and the table total (RN-02, RN-05)
    const price = mockPratos.find((d) => d.id === 'd4')!.preco
    expect(rows[0].textContent).toMatch(/1\s*pedido/)
    expect(rows[0].textContent).toMatch(/1\s*em produção/)
    expect(rows[0].textContent).toContain(formatCurrency(price * 2))
    expect(rows[1].textContent).toContain(formatCurrency(price))
    expect(rows[2].textContent).toMatch(/1\s*pedido/)
    expect(screen.getByText('abertas', { exact: false }).parentElement!.textContent).toContain(formatCurrency(price * 4))
  })

  it('007/CA-03: a comanda do cliente aparece marcada', async () => {
    await criarPedido({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 1 }] })
    await criarPedido({ mesaId: 't1', nomeCliente: 'Bia', itens: [{ pratoId: 'd4', quantidade: 1 }] })
    usePedidoStore.setState({ mesaId: 't1', nomeCliente: 'Ana' })

    renderList()

    const ana = (await screen.findByText('Ana')).closest('a')!
    expect(within(ana).getByText('sua comanda')).toBeTruthy()
    expect(within(screen.getByText('Bia').closest('a')!).queryByText('sua comanda')).toBeNull()
  })

  it('007/CA-05: mesa sem pedidos mostra o aviso e o caminho para o cardápio', async () => {
    renderList('/comandas/t9')

    expect(await screen.findByText('Nenhuma comanda nesta mesa ainda.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Ir para o cardápio/ }).getAttribute('href')).toBe('/cardapio')
  })

  it('007/CA-06: o endereço antigo da mesa leva à lista de comandas', async () => {
    renderWithProviders(<AppRoutes />, { route: '/mesa/t9' })

    expect(await screen.findByText('Nenhuma comanda nesta mesa ainda.')).toBeTruthy()
    expect(screen.getByText('Comandas da mesa')).toBeTruthy()
  })
})
