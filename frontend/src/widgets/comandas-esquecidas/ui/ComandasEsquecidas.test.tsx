import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ComandasEsquecidas } from '@/widgets/comandas-esquecidas'
import { clearToken, setToken } from '@/shared/auth/authToken'
import { renderWithProviders } from '@/shared/test'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString()
const pedido = (id: string, nomeCliente: string, hoursAgo: number) => ({
  id, mesaId: 't1', nomeMesa: 'Mesa 01', nomeCliente, itens: [], status: 'Pronto', criadoEm: at(hoursAgo), atualizadoEm: at(hoursAgo),
})

beforeEach(() => setToken('mock-kitchen-jwt'))
afterEach(() => clearToken())

describe('comandas esquecidas (spec 025)', () => {
  it('025/CA-01, CA-04: avisa a comanda parada há mais de 6 h e fecha só quando a cozinha pede', async () => {
    localStorage.setItem('hamgueria-mock-pedidos', JSON.stringify([pedido('a', 'Ana', 30), pedido('b', 'Bia', 1)]))

    renderWithProviders(<ComandasEsquecidas />)

    const section = await screen.findByRole('region', { name: /comanda aberta sem pedido há mais de 6 h/ })
    expect(within(section).getByText('Ana')).toBeTruthy()
    expect(within(section).queryByText('Bia')).toBeNull()
    expect(section.textContent).toContain('há 30 h')

    await userEvent.click(within(section).getByRole('button', { name: 'Fechar comanda' }))

    await vi.waitFor(() => expect(screen.queryByRole('region', { name: /sem pedido/ })).toBeNull())
  })

  it('025/CA-02: sem comanda parada, nenhum aviso', async () => {
    localStorage.setItem('hamgueria-mock-pedidos', JSON.stringify([pedido('b', 'Bia', 1)]))

    renderWithProviders(<ComandasEsquecidas />)

    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('025/CA-02 (falha): "Ana" e "ana" são a mesma comanda; pedido recente de qualquer uma tira do aviso', async () => {
    localStorage.setItem('hamgueria-mock-pedidos', JSON.stringify([pedido('a', 'Ana', 10), pedido('b', 'ana', 1)]))

    renderWithProviders(<ComandasEsquecidas />)

    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('region')).toBeNull()
  })
})
