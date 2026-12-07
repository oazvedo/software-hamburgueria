import { beforeEach, describe, expect, it } from 'vitest'
import { migrarComandaSalva, usePedidoStore } from '@/entities/pedido/model/pedidoStore'
import { mockPratos } from '@/shared/mocks/data'

const [burger, chopp] = [mockPratos[3], mockPratos[10]]
const store = () => usePedidoStore.getState()

beforeEach(() => usePedidoStore.setState({ mesaId: null, nomeCliente: '', itens: [] }))

describe('carrinho do pedido', () => {
  it('001/CA-02: adicionar o mesmo prato soma a quantidade em vez de duplicar', () => {
    store().addDish(burger)
    store().addDish(burger)
    store().addDish(chopp)

    expect(store().itens.map((i) => [i.pratoId, i.quantidade])).toEqual([
      [burger.id, 2],
      [chopp.id, 1],
    ])
  })

  it('001/CA-02: mudar quantidade e observação atualiza o item', () => {
    store().addDish(burger)
    store().setQuantity(burger.id, 3)
    store().setNotes(burger.id, 'sem cebola')

    expect(store().itens[0]).toMatchObject({ quantidade: 3, observacao: 'sem cebola' })
  })

  it('001/CA-02: quantidade zero remove o item', () => {
    store().addDish(burger)
    store().setQuantity(burger.id, 0)

    expect(store().itens).toEqual([])
  })

  it('001/CA-03: limpar o carrinho mantém mesa e nome da comanda para o próximo pedido', () => {
    store().setTable('t1')
    store().setCustomerName('Ana')
    store().addDish(burger)

    store().clear()

    expect(store()).toMatchObject({ itens: [], mesaId: 't1', nomeCliente: 'Ana' })
  })

  it('001/RN-06: trocar de mesa limpa o nome da comanda', () => {
    store().setTable('t1')
    store().setCustomerName('Ana')

    store().setTable('t2')

    expect(store()).toMatchObject({ mesaId: 't2', nomeCliente: '' })
  })
})

describe('comanda salva no aparelho (spec 027)', () => {
  it('027/CA-06: a comanda salva antes da troca de nomes continua aberta com os nomes novos', () => {
    expect(migrarComandaSalva({ tableId: 't3', customerName: 'Ana' }, 0)).toEqual({ mesaId: 't3', nomeCliente: 'Ana' })
  })

  it('027/CA-06 (falha): nada salvo, ou salvo pela metade, começa sem mesa e sem nome', () => {
    expect(migrarComandaSalva(undefined, 0)).toEqual({ mesaId: null, nomeCliente: '' })
    expect(migrarComandaSalva({ tableId: 't3' }, 0)).toEqual({ mesaId: 't3', nomeCliente: '' })
  })

  it('027/CA-06: a comanda já salva com os nomes novos é lida como está', () => {
    expect(migrarComandaSalva({ mesaId: 't1', nomeCliente: 'Bia' }, 1)).toEqual({ mesaId: 't1', nomeCliente: 'Bia' })
  })
})
