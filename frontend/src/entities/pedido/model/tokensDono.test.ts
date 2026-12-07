import { describe, expect, it } from 'vitest'
import { cancelarPedido, criarPedido, obterPedido, atualizarStatusPedido } from '@/entities/pedido'
import { clearToken, setToken } from '@/shared/auth/authToken'

const pedido = () => criarPedido({ mesaId: 't1', nomeCliente: 'Ana', itens: [{ pratoId: 'd4', quantidade: 1 }] })
const status = (e: unknown) => (e as { response?: { status: number } }).response?.status

describe('dono do pedido (spec 012)', () => {
  it('012/CA-01, CA-02: quem criou o pedido neste aparelho cancela com o token guardado', async () => {
    const created = await pedido()

    await cancelarPedido(created.id)

    expect((await obterPedido(created.id)).status).toBe('Cancelado')
    expect((await obterPedido(created.id)).tokenDono).toBeUndefined()
  })

  it('012/CA-03 (falha): sem o token (outro aparelho), cancelar é negado', async () => {
    const created = await pedido()
    localStorage.removeItem('hamgueria-owner-tokens')

    const error = await cancelarPedido(created.id).catch((e: unknown) => e)

    expect(status(error)).toBe(403)
    expect((await obterPedido(created.id)).status).toBe('Criado')
  })

  it('012/CA-05 (falha): pedido servido não pode ser cancelado nem voltar de status', async () => {
    const created = await pedido()
    setToken('mock-kitchen-jwt')
    await atualizarStatusPedido(created.id, 'Pronto')

    expect(status(await cancelarPedido(created.id).catch((e: unknown) => e))).toBe(400)
    expect(status(await atualizarStatusPedido(created.id, 'Criado').catch((e: unknown) => e))).toBe(400)
    clearToken()
    expect((await obterPedido(created.id)).status).toBe('Pronto')
  })
})
