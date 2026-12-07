import { http, HttpResponse } from 'msw'
import { mockPratos, mockMesas } from '@/shared/mocks/data'
import {
  hasErrors,
  problems,
  validarComanda,
  validarCriarPedido,
  validarPrato,
  validarMesa,
  validarAtualizarPedido,
  type ItemPedidoEntrada,
} from '@/shared/mocks/validation'

type MockStatus = 'Created' | 'Draft' | 'Cancelled' | 'Done'

interface PedidoGuardado {
  id: string
  tableId: string
  tableName: string
  customerName: string
  items: Array<{ dishId: string; dishName: string; price: number; quantity: number; notes: string }>
  status: MockStatus
  createdAt: string
  updatedAt: string
}

// localStorage-backed store so mock state is shared across tabs (MSW resolvers
// run per-page, so an in-memory Map wouldn't be visible from the /producao tab).
// Status is driven manually by the kitchen — orders stay 'Created' until an
// admin finalizes or cancels them.
const STORE_KEY = 'hamgueria-mock-orders'

function carregarPedidos(): PedidoGuardado[] {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]') as PedidoGuardado[]
  } catch {
    return []
  }
}

function salvarPedidos(list: PedidoGuardado[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(list))
  } catch {
    /* ignore storage errors */
  }
}

// Comanda closures: { "<tableId>|<lowercase name>": closedAt ISO }.
const CLOSURES_KEY = 'hamgueria-mock-closures'

function carregarFechamentos(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CLOSURES_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

function salvarFechamentos(map: Record<string, string>): void {
  try {
    localStorage.setItem(CLOSURES_KEY, JSON.stringify(map))
  } catch {
    /* ignore storage errors */
  }
}

const chaveFechamento = (tableId: string, name: string) => `${tableId}|${name.toLowerCase()}`

// A comanda is closed for an order if it was closed at/after the order was placed.
function comFechamento(pedido: PedidoGuardado, fechamentos = carregarFechamentos()) {
  const closedAt = fechamentos[chaveFechamento(pedido.tableId, pedido.customerName)]
  const comandaClosed = Boolean(closedAt) && new Date(pedido.createdAt).getTime() <= new Date(closedAt).getTime()
  return { ...pedido, comandaClosed }
}

const MOCK_TOKEN = 'mock-kitchen-jwt'

function isAuthed(request: Request): boolean {
  return request.headers.get('Authorization') === `Bearer ${MOCK_TOKEN}`
}

// Same order of checks as OrderService: dish exists, then dish is active (spec 003, CA-09).
function resolverItens(items: ItemPedidoEntrada[]) {
  const resolved: PedidoGuardado['items'] = []
  for (const it of items) {
    const prato = mockPratos.find((d) => d.id === it.dishId)
    if (!prato) return problems.notFound('O prato informado não existe.')
    if (!prato.isActive) return problems.businessRule(`O prato ${prato.name} não está disponível.`)
    const existing = resolved.find((r) => r.dishId === prato.id)
    if (existing) {
      // Repeated dishes merge into one item (001/RN-04).
      existing.quantity += it.quantity ?? 0
      if (it.notes) existing.notes = it.notes
    } else {
      resolved.push({ dishId: prato.id, dishName: prato.name, price: prato.price, quantity: it.quantity ?? 0, notes: it.notes ?? '' })
    }
  }
  return resolved
}

// Kitchen-only dish and table writes: validated like the server, echoed back (no screen keeps them).
function ecoPrato(id: string, body: Record<string, unknown>) {
  const now = new Date().toISOString()
  return { ...body, id, name: String(body.name).trim(), isActive: true, createdAt: now, updatedAt: now }
}

function ecoMesa(id: string, body: { tableName?: string }) {
  const now = new Date().toISOString()
  return { id, tableName: String(body.tableName).trim(), isActive: true, createdAt: now, updatedAt: now }
}

export const handlers = [
  // Same contract as the API's health probe (spec 004): plain text, no details.
  http.get('/api/health', () => HttpResponse.text('Healthy')),
  // Spec 005: database and queue, with the events waiting to be sent. In mock mode everything is up.
  http.get('/api/health/details', () =>
    HttpResponse.json({ status: 'Healthy', database: 'Healthy', queue: 'Healthy', pendingEvents: 0 }),
  ),
  http.get('/api/dish', () => HttpResponse.json(mockPratos)),
  http.get('/api/table', () => HttpResponse.json(mockMesas)),

  http.post('/api/auth/login', async ({ request }) => {
    const { username, password } = (await request.json()) as {
      username: string
      password: string
    }
    if (username === 'admin' && password === 'admin123') {
      return HttpResponse.json({
        token: MOCK_TOKEN,
        expiresAt: new Date(Date.now() + 8 * 3600_000).toISOString(),
      })
    }
    return problems.invalidCredentials()
  }),

  http.post('/api/dish', async ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as Record<string, unknown>
    const errors = validarPrato(body)
    if (hasErrors(errors)) return problems.validation(errors)
    return HttpResponse.json(ecoPrato(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/dish/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as Record<string, unknown>
    const errors = validarPrato(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockPratos.some((d) => d.id === params.id)) return problems.notFound('Prato não encontrado.')
    return HttpResponse.json(ecoPrato(String(params.id), body))
  }),

  http.post('/api/table', async ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { tableName?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    return HttpResponse.json(ecoMesa(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/table/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { tableName?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockMesas.some((t) => t.id === params.id)) return problems.notFound('Mesa não encontrada.')
    return HttpResponse.json(ecoMesa(String(params.id), body))
  }),

  http.post('/api/order', async ({ request }) => {
    const body = (await request.json()) as { tableId: string; customerName: string; items: ItemPedidoEntrada[] }
    const errors = validarCriarPedido(body)
    if (hasErrors(errors)) return problems.validation(errors)
    const mesa = mockMesas.find((t) => t.id === body.tableId)
    if (!mesa) return problems.notFound('A mesa informada não existe.')
    const items = resolverItens(body.items)
    if (!Array.isArray(items)) return items
    const now = new Date().toISOString()
    const pedido: PedidoGuardado = {
      id: crypto.randomUUID(),
      tableId: body.tableId,
      tableName: mesa.tableName,
      customerName: body.customerName.trim(),
      items,
      status: 'Created',
      createdAt: now,
      updatedAt: now,
    }
    const list = carregarPedidos()
    list.push(pedido)
    salvarPedidos(list)
    return HttpResponse.json({ ...pedido, comandaClosed: false }, { status: 201 })
  }),

  // Public: close (settle) a comanda so it leaves the active tabs.
  http.post('/api/order/comanda/close', async ({ request }) => {
    const { tableId, customerName } = (await request.json()) as {
      tableId: string
      customerName: string
    }
    const errors = validarComanda('tableId', 'customerName', tableId, customerName)
    if (hasErrors(errors)) return problems.validation(errors)
    const fechamentos = carregarFechamentos()
    fechamentos[chaveFechamento(tableId, customerName.trim())] = new Date().toISOString()
    salvarFechamentos(fechamentos)
    return new HttpResponse(null, { status: 204 })
  }),

  // Kitchen board — requires the admin token.
  http.get('/api/order', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const fechamentos = carregarFechamentos()
    return HttpResponse.json(carregarPedidos().map((o) => comFechamento(o, fechamentos)))
  }),

  http.patch('/api/order/:id/status', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    pedido.status = (await request.json()) as MockStatus
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch('/api/order/:id/cancel', ({ params }) => {
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    pedido.status = 'Cancelled'
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  // Comanda must be registered before the :id route (MSW matches top-down).
  http.get('/api/order/comanda', ({ request }) => {
    const url = new URL(request.url)
    const tableId = url.searchParams.get('tableId')
    const clienteBruto = url.searchParams.get('customer') ?? ''
    const errors = validarComanda('tableId', 'customer', tableId, clienteBruto)
    if (hasErrors(errors)) return problems.validation(errors)
    const customer = clienteBruto.toLowerCase()
    const fechamentos = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.tableId === tableId && o.customerName.toLowerCase() === customer)
      .map((o) => comFechamento(o, fechamentos))
    return HttpResponse.json(list)
  }),

  http.get('/api/order/table/:tableId', ({ params }) => {
    const fechamentos = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.tableId === params.tableId)
      .map((o) => comFechamento(o, fechamentos))
    return HttpResponse.json(list)
  }),

  http.put('/api/order/:id', async ({ request, params }) => {
    const body = (await request.json()) as { items: ItemPedidoEntrada[] }
    const errors = validarAtualizarPedido(body)
    if (hasErrors(errors)) return problems.validation(errors)
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    const items = resolverItens(body.items)
    if (!Array.isArray(items)) return items
    pedido.items = items
    pedido.status = 'Draft'
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return HttpResponse.json({ ...pedido, comandaClosed: false })
  }),

  http.get('/api/order/:id', ({ params }) => {
    const pedido = carregarPedidos().find((o) => o.id === params.id)
    if (!pedido) return problems.notFound()
    return HttpResponse.json(comFechamento(pedido))
  }),
]
