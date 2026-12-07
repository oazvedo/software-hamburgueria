import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { usePedidoStore } from '@/entities/pedido'
import { useEnviarPedido } from '@/features/enviar-pedido/model/useEnviarPedido'
import { mockPratos } from '@/shared/mocks/data'
import { QueryWrapper, server } from '@/shared/test'
import { toast } from 'sonner'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

beforeEach(() => {
  vi.clearAllMocks()
  usePedidoStore.setState({ tableId: 't1', customerName: 'Ana', items: [] })
  usePedidoStore.getState().adicionarPrato(mockPratos[3])
})

const submit = async () => {
  const { result } = renderHook(() => useEnviarPedido(), { wrapper: QueryWrapper })
  act(() => result.current.mutate())
  await waitFor(() => expect(result.current.isPending).toBe(false))
  return result.current
}

describe('envio do pedido', () => {
  it('001/CA-03: pedido enviado é criado como recebido e o carrinho esvazia, mantendo mesa e nome', async () => {
    const mutation = await submit()

    expect(mutation.isSuccess).toBe(true)
    expect(mutation.data).toMatchObject({ status: 'Created', customerName: 'Ana', tableId: 't1' })
    expect(usePedidoStore.getState()).toMatchObject({ items: [], tableId: 't1', customerName: 'Ana' })
  })

  it('001/CA-04: se o servidor recusa o pedido, o carrinho é mantido', async () => {
    server.use(
      http.post('/api/order', () =>
        HttpResponse.json(
          {
            type: 'https://hamgueria.dev/erros/validacao',
            title: 'Alguns dados não passaram na checagem.',
            status: 400,
            errors: { customerName: ['Informe o nome da comanda.'] },
          },
          { status: 400 },
        ),
      ),
    )

    const mutation = await submit()

    expect(mutation.isError).toBe(true)
    expect(usePedidoStore.getState().items).toHaveLength(1)
    // The checkout shows field errors next to the field; no generic toast on top of it.
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('003/CA-12: prato inativo mostra a mensagem do sistema no aviso, e não o texto genérico', async () => {
    mockPratos[3].isActive = false
    try {
      const mutation = await submit()

      expect(mutation.isError).toBe(true)
      expect(toast.error).toHaveBeenCalledWith('O prato Burger Monolito não está disponível.')
      expect(usePedidoStore.getState().items).toHaveLength(1)
    } finally {
      mockPratos[3].isActive = true
    }
  })

  it('003/CA-12: falha inesperada mostra a mensagem neutra do sistema', async () => {
    server.use(
      http.post('/api/order', () =>
        HttpResponse.json(
          { type: 'https://hamgueria.dev/erros/falha', title: 'Algo deu errado do nosso lado. Tente de novo.', status: 500 },
          { status: 500 },
        ),
      ),
    )

    await submit()

    expect(toast.error).toHaveBeenCalledWith('Algo deu errado do nosso lado. Tente de novo.')
  })

  it('003/CA-12: sem resposta do servidor, o aviso usa o texto da tela', async () => {
    server.use(http.post('/api/order', () => HttpResponse.error()))

    await submit()

    expect(toast.error).toHaveBeenCalledWith('Erro ao enviar o pedido.')
  })
})
