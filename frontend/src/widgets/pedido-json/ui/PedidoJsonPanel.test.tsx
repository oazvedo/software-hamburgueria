import { beforeEach, describe, expect, it } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePedidoStore } from '@/entities/pedido'
import { PedidoJsonPanel } from '@/widgets/pedido-json'
import { mockPratos } from '@/shared/mocks/data'
import { renderWithProviders } from '@/shared/test'

const burger = mockPratos[3]
const jsonText = () => document.querySelector('pre')?.textContent ?? ''

beforeEach(() => usePedidoStore.setState({ mesaId: 't1', nomeCliente: '', itens: [] }))

describe('painel JSON', () => {
  it('001/CA-02: o JSON reflete na hora o prato adicionado e a quantidade alterada', async () => {
    renderWithProviders(<PedidoJsonPanel />)
    expect(jsonText()).not.toContain(burger.nome)

    act(() => usePedidoStore.getState().addDish(burger))
    expect(jsonText()).toContain(`"dish": "${burger.nome}"`) // nome-antigo: chave mostrada no painel JSON (RN-01)
    expect(jsonText()).toContain('"quantity": 1')

    await userEvent.click(screen.getByRole('button', { name: 'Aumentar' }))
    expect(jsonText()).toContain('"quantity": 2')
  })

  it('001/CA-02: a observação digitada aparece no JSON', async () => {
    usePedidoStore.setState({ itens: [] })
    act(() => usePedidoStore.getState().addDish(burger))
    renderWithProviders(<PedidoJsonPanel />)

    await userEvent.type(screen.getByPlaceholderText(/observações/), 'sem cebola')

    expect(jsonText()).toContain('"obs": "sem cebola"')
  })

  it('003/CA-03: o botão Aumentar para em 20 unidades', async () => {
    act(() => usePedidoStore.getState().addDish(burger))
    act(() => usePedidoStore.getState().setQuantity(burger.id, 19))
    renderWithProviders(<PedidoJsonPanel />)
    const more = screen.getByRole('button', { name: 'Aumentar' }) as HTMLButtonElement

    await userEvent.click(more)

    expect(jsonText()).toContain('"quantity": 20')
    expect(more.disabled).toBe(true)
  })

  it('003/CA-03: adicionar o mesmo prato pelo cardápio não passa de 20', () => {
    for (let i = 0; i < 25; i++) act(() => usePedidoStore.getState().addDish(burger))

    expect(usePedidoStore.getState().itens[0].quantidade).toBe(20)
  })

  it('006/CA-04: sem mesa escolhida, a instrução aparece como texto comum', () => {
    usePedidoStore.setState({ mesaId: null })
    act(() => usePedidoStore.getState().addDish(burger))
    renderWithProviders(<PedidoJsonPanel />)

    const hint = screen.getByText('Selecione uma mesa para enviar o pedido.')
    expect(hint.className).not.toContain('font-mono')
    expect(hint.textContent).not.toMatch(/^\s*\/\//)
  })

  it('006/CA-10: as bolinhas da janela usam tokens da paleta e ficam fora do leitor de tela', () => {
    renderWithProviders(<PedidoJsonPanel />)

    const dots = screen.getByTestId('window-dots')
    expect(dots.getAttribute('aria-hidden')).toBe('true')
    expect(dots.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i)
    expect([...dots.children].map((d) => d.className.match(/bg-window-\w+/)?.[0])).toEqual([
      'bg-window-close',
      'bg-window-minimize',
      'bg-window-zoom',
    ])
  })
})
