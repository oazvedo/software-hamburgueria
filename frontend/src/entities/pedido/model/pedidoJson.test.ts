import { describe, expect, it } from 'vitest'
import { montarPedidoJson, montarPedidoPayload } from '@/entities/pedido/model/pedidoJson'
import type { ItemPedido } from '@/entities/pedido/model/types'

const item = (over: Partial<ItemPedido> = {}): ItemPedido => ({
  pratoId: 'd4', nome: 'Burger Monolito', categoria: 'Hamburgueres', preco: 34.9, quantidade: 2, observacao: '', ...over,
})

describe('JSON do pedido', () => {
  it('001/CA-02: o JSON mostra comanda, itens, observação e total', () => {
    const json = montarPedidoJson({ mesaId: 't1', nomeCliente: 'Ana', itens: [item({ observacao: ' sem cebola ' })] })

    expect(json).toEqual({
      comanda: 'Ana',
      tableId: 't1', // nome-antigo: chave mostrada no painel JSON (spec 027 RN-01)
      items: [{ dishId: 'd4', dish: 'Burger Monolito', category: 'Hamburgueres', quantity: 2, unitPrice: 34.9, obs: 'sem cebola' }], // nome-antigo: texto do painel JSON (RN-01)
      total: 69.8,
    })
  })

  it('001/CA-03: o payload enviado tem só o que o servidor espera, com o nome sem espaços', () => {
    const payload = montarPedidoPayload({ mesaId: 't1', nomeCliente: '  Ana ', itens: [item()] })

    expect(payload).toEqual({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 2, observacao: undefined }] })
  })

  it('001/CA-04: pedido sem nome de comanda não é montado', () => {
    expect(() => montarPedidoPayload({ mesaId: 't1', nomeCliente: ' ', itens: [item()] })).toThrow(/nome da comanda/)
  })

  it('001/CA-04: pedido sem mesa não é montado', () => {
    expect(() => montarPedidoPayload({ mesaId: null, nomeCliente: 'Ana', itens: [item()] })).toThrow(/mesa/)
  })
})
