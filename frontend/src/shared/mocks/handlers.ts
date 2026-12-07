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
// Owner tokens kept apart from the orders, like the API keeps only a hash (ADR 0030): GET never returns them.
const OWNER_KEY = 'hamgueria-mock-owner-tokens'

function loadOwnerTokens(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(OWNER_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

/** The kitchen, or whoever holds the token returned when the order was created (spec 012). */
function mayChange(request: Request, orderId: string): boolean {
  if (isAuthed(request)) return true
  const token = request.headers.get('X-Order-Token')
  return Boolean(token) && loadOwnerTokens()[orderId] === token
}

// Same moves as Order.CanMoveTo in the API: served and cancelled are final.
const MOVES: Record<MockStatus, MockStatus[]> = {
  Created: ['Draft', 'Done', 'Cancelled'],
  Draft: ['Draft', 'Created', 'Done', 'Cancelled'],
  Done: [],
  Cancelled: [],
}
const FINAL_LABEL: Partial<Record<MockStatus, string>> = { Done: 'já servido', Cancelled: 'cancelado' }
const STATUS_LABEL: Record<MockStatus, string> = { Draft: 'rascunho', Created: 'em produção', Done: 'servido', Cancelled: 'cancelado' }
const FORBIDDEN = 'Só quem fez o pedido (ou a cozinha) pode alterar ou cancelar.'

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
function comFechamento(pedido: PedidoGuardado, closures = carregarFechamentos()) {
  const closedAt = closures[chaveFechamento(pedido.tableId, pedido.customerName)]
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
function echoDish(id: string, body: Record<string, unknown>) {
  const now = new Date().toISOString()
  return { ...body, id, name: String(body.name).trim(), isActive: true, createdAt: now, updatedAt: now }
}

function echoTable(id: string, body: { tableName?: string }) {
  const now = new Date().toISOString()
  return { id, tableName: String(body.tableName).trim(), isActive: true, createdAt: now, updatedAt: now }
}

// Audit trail as the API would have it (ADR 0027): one INSERT per order (author = comanda name) and, when the kitchen
// moved it, an UPDATE of Status by "admin". Newest first, filtered by table and paged like GET /api/audit.
function mockAuditEntries() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
  const entries = carregarPedidos().flatMap((o) => {
    const row = { Id: o.id, TableId: o.tableId, CustomerName: o.customerName, Status: 'Created' }
    const created = {
      table: 'Orders', operation: 'INSERT', rowId: o.id, changedFields: [], oldValues: null,
      newValues: JSON.stringify(row), author: o.customerName, frontendUrl: `${origin}/cardapio`, requestId: null, createdAt: o.createdAt,
    }
    if (o.status === 'Created') return [created]
    const updated = {
      ...created, operation: 'UPDATE', changedFields: ['Status'], oldValues: JSON.stringify(row),
      newValues: JSON.stringify({ ...row, Status: o.status }), author: 'admin', frontendUrl: `${origin}/producao`, createdAt: o.updatedAt,
    }
    return [created, updated]
  })
  return entries
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((e, i, all) => ({ id: all.length - i, ...e }))
}

export const handlers = [
  // Browser telemetry (spec 023): the mock accepts and drops it.
  http.post('/api/telemetry/client-error', () => new HttpResponse(null, { status: 204 })),
  http.post('/api/telemetry/vitals', () => new HttpResponse(null, { status: 204 })),
  http.get('/api/audit', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const url = new URL(request.url)
    const tabela = url.searchParams.get('table')
    const page = Number(url.searchParams.get('page') ?? 1)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 50)
    const all = mockAuditEntries().filter((e) => !tabela || e.table === tabela)
    const items = all.slice((page - 1) * pageSize, page * pageSize)
    return HttpResponse.json({ items, page, pageSize, hasMore: all.length > page * pageSize })
  }),
  // Same contract as the API's health probe (spec 004): plain text, no details.
  http.get('/api/health', () => HttpResponse.text('Healthy')),
  // Spec 005: database and queue, with the events waiting to be sent. In mock mode everything is up.
  http.get('/api/health/details', () =>
    HttpResponse.json({ status: 'Healthy', database: 'Healthy', queue: 'Healthy', pendingEvents: 0 }),
  ),
  http.get('/api/dish', ({ request }) =>
    HttpResponse.json(new URL(request.url).searchParams.get('active') === 'true' ? mockPratos.filter((d) => d.isActive) : mockPratos),
  ),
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
    return HttpResponse.json(echoDish(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/dish/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as Record<string, unknown>
    const errors = validarPrato(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockPratos.some((d) => d.id === params.id)) return problems.notFound('Prato não encontrado.')
    return HttpResponse.json(echoDish(String(params.id), body))
  }),

  http.post('/api/table', async ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { tableName?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    return HttpResponse.json(echoTable(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/table/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { tableName?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockMesas.some((t) => t.id === params.id)) return problems.notFound('Mesa não encontrada.')
    return HttpResponse.json(echoTable(String(params.id), body))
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
    const ownerToken = crypto.randomUUID()
    localStorage.setItem(OWNER_KEY, JSON.stringify({ ...loadOwnerTokens(), [pedido.id]: ownerToken }))
    return HttpResponse.json({ ...pedido, comandaClosed: false, ownerToken }, { status: 201 })
  }),

  // Public: close (settle) a comanda so it leaves the active tabs.
  http.post('/api/order/comanda/close', async ({ request }) => {
    const { tableId, customerName } = (await request.json()) as {
      tableId: string
      customerName: string
    }
    const errors = validarComanda('tableId', 'customerName', tableId, customerName)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockMesas.some((t) => t.id === tableId)) return problems.notFound('A mesa informada não existe.')
    const closures = carregarFechamentos()
    closures[chaveFechamento(tableId, customerName.trim())] = new Date().toISOString()
    salvarFechamentos(closures)
    return new HttpResponse(null, { status: 204 })
  }),

  // Kitchen board — requires the admin token.
  http.get('/api/order', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const closures = carregarFechamentos()
    // Same bound as the API (spec 020): in progress at any age, finished in the last 24 h, newest first, up to 500.
    const since = Date.now() - 24 * 60 * 60 * 1000
    const visible = carregarPedidos()
      .filter((o) => !['Done', 'Cancelled'].includes(o.status) || Date.parse(o.updatedAt) >= since)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 500)
    return HttpResponse.json(visible.map((o) => comFechamento(o, closures)))
  }),

  http.patch('/api/order/:id/status', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    const next = (await request.json()) as MockStatus
    if (!MOVES[pedido.status].includes(next))
      return problems.businessRule(
        FINAL_LABEL[pedido.status]
          ? `Um pedido ${FINAL_LABEL[pedido.status]} não muda mais de status.`
          : `O pedido não pode ir de ${STATUS_LABEL[pedido.status]} para ${STATUS_LABEL[next]}.`,
      )
    pedido.status = next
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch('/api/order/:id/cancel', ({ request, params }) => {
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    if (!mayChange(request, pedido.id)) return problems.forbidden(FORBIDDEN)
    if (!MOVES[pedido.status].includes('Cancelled'))
      return problems.businessRule(`Um pedido ${FINAL_LABEL[pedido.status]} não pode ser cancelado.`)
    pedido.status = 'Cancelled'
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  // Comanda must be registered before the :id route (MSW matches top-down).
  http.get('/api/order/comanda', ({ request }) => {
    const url = new URL(request.url)
    const tableId = url.searchParams.get('tableId')
    const rawCustomer = url.searchParams.get('customer') ?? ''
    const errors = validarComanda('tableId', 'customer', tableId, rawCustomer)
    if (hasErrors(errors)) return problems.validation(errors)
    const customer = rawCustomer.toLowerCase()
    const closures = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.tableId === tableId && o.customerName.toLowerCase() === customer)
      .map((o) => comFechamento(o, closures))
    return HttpResponse.json(list)
  }),

  http.get('/api/order/table/:tableId', ({ params }) => {
    const closures = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.tableId === params.tableId)
      .map((o) => comFechamento(o, closures))
    return HttpResponse.json(list)
  }),

  http.put('/api/order/:id', async ({ request, params }) => {
    const body = (await request.json()) as { items: ItemPedidoEntrada[] }
    const errors = validarAtualizarPedido(body)
    if (hasErrors(errors)) return problems.validation(errors)
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    if (!mayChange(request, pedido.id)) return problems.forbidden(FORBIDDEN)
    if (!MOVES[pedido.status].includes('Draft'))
      return problems.businessRule(`Um pedido ${FINAL_LABEL[pedido.status]} não pode mais ser alterado.`)
    const items = resolverItens(body.items)
    if (!Array.isArray(items)) return items
    pedido.items = items
    pedido.status = 'Draft'
    pedido.updatedAt = new Date().toISOString()
    salvarPedidos(list)
    return HttpResponse.json({ ...pedido, comandaClosed: false })
  }),

  // Spec 025: open comandas with no order for `hours` (same rule as OrderService.GetIdleComandasAsync).
  http.get('/api/order/comandas/idle', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const hours = Number(new URL(request.url).searchParams.get('hours') ?? 6)
    if (!(hours >= 1 && hours <= 72)) return problems.validation({ hours: ['As horas vão de 1 a 72.'] })
    const cutoff = Date.now() - hours * 3_600_000
    const closures = carregarFechamentos()
    // Same as the API: a comanda is table + name ignoring case, and only orders after its last closing count.
    const groups = new Map<string, { tableId: string; tableName: string; customerName: string; lastOrderAt: string; orders: number }>()
    for (const o of carregarPedidos()) {
      const key = chaveFechamento(o.tableId, o.customerName)
      if (closures[key] && o.createdAt <= closures[key]) continue
      const g = groups.get(key) ?? { tableId: o.tableId, tableName: o.tableName, customerName: o.customerName, lastOrderAt: o.createdAt, orders: 0 }
      g.orders++
      if (o.createdAt >= g.lastOrderAt) {
        g.lastOrderAt = o.createdAt
        g.customerName = o.customerName
      }
      groups.set(key, g)
    }
    const idle = [...groups.values()]
      .filter((g) => Date.parse(g.lastOrderAt) < cutoff)
      .sort((a, b) => a.lastOrderAt.localeCompare(b.lastOrderAt))
    return HttpResponse.json(idle)
  }),

  http.get('/api/order/:id', ({ params }) => {
    const pedido = carregarPedidos().find((o) => o.id === params.id)
    if (!pedido) return problems.notFound()
    return HttpResponse.json(comFechamento(pedido))
  }),
]
