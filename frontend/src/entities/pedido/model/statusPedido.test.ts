import { describe, expect, it } from 'vitest'
import { STATUS_META, obterPipeline, estaFinalizado } from '@/entities/pedido/model/statusPedido'

const states = (status: Parameters<typeof obterPipeline>[0]) => obterPipeline(status).map((s) => s.state)

describe('pipeline do pedido', () => {
  it('001/CA-06: pedido recebido está em produção, com "servido" pendente', () => {
    expect(states('Criado')).toEqual(['complete', 'active', 'pending'])
  })

  it('001/CA-06: pedido servido completa o pipeline inteiro', () => {
    expect(states('Pronto')).toEqual(['complete', 'complete', 'complete'])
  })

  it('001/RN-05: pedido cancelado falha na etapa de produção', () => {
    expect(states('Cancelado')).toEqual(['complete', 'failed', 'pending'])
  })

  it('001/CA-06: o acompanhamento para só em servido ou cancelado', () => {
    expect(estaFinalizado('Pronto')).toBe(true)
    expect(estaFinalizado('Cancelado')).toBe(true)
    expect(estaFinalizado('Criado')).toBe(false)
  })

  it('006/CA-08: as dicas de status não têm emoji', () => {
    for (const meta of Object.values(STATUS_META)) expect(meta.hint).not.toMatch(/\p{Extended_Pictographic}/u)
  })
})
