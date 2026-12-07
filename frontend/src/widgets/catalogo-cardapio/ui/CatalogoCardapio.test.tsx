import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { usePedidoStore } from '@/entities/pedido'
import { CatalogoCardapio } from '@/widgets/catalogo-cardapio'
import { mockPratos } from '@/shared/mocks/data'
import { renderWithProviders, server } from '@/shared/test'

const EMOJI = /\p{Extended_Pictographic}/u

beforeEach(() => usePedidoStore.setState({ mesaId: 't1', nomeCliente: '', itens: [] }))

describe('cardápio', () => {
  it('008/CA-01: nenhum emoji na tela; categorias com ícone da biblioteca, fora do leitor de tela', async () => {
    renderWithProviders(<CatalogoCardapio />)

    const nav = await screen.findByRole('navigation', { name: 'Categorias do cardápio' })
    expect(document.body.textContent).not.toMatch(EMOJI)
    for (const link of within(nav).getAllByRole('link')) {
      expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it('008/CA-02: cada categoria é um atalho para a sua seção, na mesma página', async () => {
    renderWithProviders(<CatalogoCardapio />)

    const nav = await screen.findByRole('navigation', { name: 'Categorias do cardápio' })
    const links = within(nav).getAllByRole('link')
    expect(links.length).toBe(5)
    for (const link of links) {
      const target = link.getAttribute('href')!.slice(1)
      expect(document.getElementById(target)?.tagName).toBe('SECTION')
    }
    expect(links[0].getAttribute('aria-current')).toBe('true')
  })

  it('008/CA-03: prato inativo não aparece, e categoria sem prato ativo some', async () => {
    const pratos = mockPratos.map((d) => (d.categoria === 'Sobremesas' || d.id === 'd1' ? { ...d, ativo: false } : d))
    server.use(http.get('/api/prato', () => HttpResponse.json(pratos)))

    renderWithProviders(<CatalogoCardapio />)

    await screen.findByRole('navigation', { name: 'Categorias do cardápio' })
    expect(screen.queryByText(mockPratos[0].nome)).toBeNull()
    expect(screen.getByText(mockPratos[1].nome)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Deploy/ })).toBeNull()
  })

  it('008/CA-04: depois de adicionar, o card vira um seletor de quantidade com o nome do prato', async () => {
    renderWithProviders(<CatalogoCardapio />)
    const prato = mockPratos[1]
    const card = (await screen.findByText(prato.nome)).closest('article')!

    await userEvent.click(within(card).getByRole('button', { name: 'Adicionar' }))
    await userEvent.click(within(card).getByRole('button', { name: `Mais um ${prato.nome}` }))

    expect(usePedidoStore.getState().itens.find((i) => i.pratoId === prato.id)?.quantidade).toBe(2)
    await userEvent.click(within(card).getByRole('button', { name: `Tirar um ${prato.nome}` }))
    await userEvent.click(within(card).getByRole('button', { name: `Tirar um ${prato.nome}` }))
    expect(usePedidoStore.getState().itens).toHaveLength(0)
    expect(within(card).getByRole('button', { name: 'Adicionar' })).toBeTruthy()
  })

  it('008/CA-05 (falha): cardápio fora do ar mostra o motivo em português, sem expor a rota', async () => {
    server.use(http.get('/api/prato', () => HttpResponse.json({}, { status: 500 })))

    renderWithProviders(<CatalogoCardapio />)

    expect(await screen.findByText('Não foi possível carregar o cardápio')).toBeTruthy()
    expect(document.body.textContent).not.toContain('/api/prato')
  })

  describe('008/RN-02: a barra marca a seção na tela', () => {
    let fire: (target: Element) => void = () => {}
    let margin = ''
    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
            margin = options?.rootMargin ?? ''
            fire = (target) =>
              cb([{ target, isIntersecting: true, boundingClientRect: { top: 0 } } as unknown as IntersectionObserverEntry], this as never)
          }
          observe() {}
          disconnect() {}
        },
      )
    })
    afterEach(() => vi.unstubAllGlobals())

    it('a seção que entra na faixa fica marcada na barra', async () => {
      renderWithProviders(<CatalogoCardapio />)
      const nav = await screen.findByRole('navigation', { name: 'Categorias do cardápio' })
      const links = within(nav).getAllByRole('link')

      act(() => fire(document.getElementById(links[1].getAttribute('href')!.slice(1))!))

      expect(links[1].getAttribute('aria-current')).toBe('true')
      expect(links[0].getAttribute('aria-current')).toBeNull()
      expect(margin).toMatch(/^-\d+px 0px -60% 0px$/)
    })

    it('no fim da página, a última categoria fica marcada mesmo sem entrar na faixa', async () => {
      renderWithProviders(<CatalogoCardapio />)
      const nav = await screen.findByRole('navigation', { name: 'Categorias do cardápio' })
      const links = within(nav).getAllByRole('link')
      Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: window.innerHeight })

      act(() => window.dispatchEvent(new Event('scroll')))

      expect(links.at(-1)!.getAttribute('aria-current')).toBe('true')
    })
  })
})
