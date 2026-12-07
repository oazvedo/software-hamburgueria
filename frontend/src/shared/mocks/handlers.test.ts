import { describe, expect, it } from 'vitest'

describe('handlers MSW', () => {
  it('004/CA-09: a verificação de saúde simulada responde saudável como a API', async () => {
    const response = await fetch(new URL('/api/health', location.origin))

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('Healthy')
  })

  it('005/CA-07: a saúde detalhada simulada tem o mesmo formato da API', async () => {
    const response = await fetch(new URL('/api/health/details', location.origin))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      status: 'Healthy',
      database: 'Healthy',
      queue: 'Healthy',
      pendingEvents: 0,
    })
  })
})

describe('020: lista da cozinha limitada no modo simulado', () => {
  it('020/CA-02: finalizado há mais de 24 h some; em andamento antigo continua', async () => {
    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
    const pedido = (id: string, status: string) => ({
      id, mesaId: 't1', nomeMesa: 'Mesa 01', nomeCliente: id, itens: [], status, criadoEm: old, atualizadoEm: old,
    })
    localStorage.setItem('hamgueria-mock-pedidos', JSON.stringify([pedido('ativo-velho', 'Criado'), pedido('servido-velho', 'Pronto')]))

    const response = await fetch(new URL('/api/pedido', location.origin), { headers: { Authorization: 'Bearer mock-kitchen-jwt' } })
    const ids = ((await response.json()) as Array<{ id: string }>).map((o) => o.id)

    expect(ids).toEqual(['ativo-velho'])
  })

  it('020/CA-03: com mais de 500 em andamento, volta exatamente os 500 mais recentes', async () => {
    const pedido = (i: number) => {
      const at = new Date(Date.now() - i * 60_000).toISOString()
      return { id: `lote-${i}`, mesaId: 't1', nomeMesa: 'Mesa 01', nomeCliente: `Lote ${i}`, itens: [], status: 'Criado', criadoEm: at, atualizadoEm: at }
    }
    localStorage.setItem('hamgueria-mock-pedidos', JSON.stringify(Array.from({ length: 520 }, (_, i) => pedido(i + 1))))

    const response = await fetch(new URL('/api/pedido', location.origin), { headers: { Authorization: 'Bearer mock-kitchen-jwt' } })
    const ids = ((await response.json()) as Array<{ id: string }>).map((o) => o.id)

    expect(ids).toHaveLength(500)
    expect(ids[0]).toBe('lote-1')
    expect(ids).not.toContain('lote-501')
  })
})
