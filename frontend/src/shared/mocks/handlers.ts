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

type MockStatus = 'Criado' | 'Rascunho' | 'Cancelado' | 'Pronto'

interface PedidoGuardado {
  id: string
  mesaId: string
  nomeMesa: string
  nomeCliente: string
  itens: Array<{ pratoId: string; nomePrato: string; preco: number; quantidade: number; observacao: string }>
  status: MockStatus
  criadoEm: string
  atualizadoEm: string
}

// localStorage-backed store so mock state is shared across tabs (MSW resolvers
// run per-page, so an in-memory Map wouldn't be visible from the /producao tab).
// Status is driven manually by the kitchen — orders stay 'Criado' until an
// admin finalizes or cancels them.
// Chave nova na spec 027: pedidos guardados com os campos antigos não são lidos.
const STORE_KEY = 'hamgueria-mock-pedidos'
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
function mayChange(request: Request, pedidoId: string): boolean {
  if (isAuthed(request)) return true
  const token = request.headers.get('X-Token-Pedido')
  return Boolean(token) && loadOwnerTokens()[pedidoId] === token
}

// Same moves as Order.CanMoveTo in the API: served and cancelled are final.
const MOVES: Record<MockStatus, MockStatus[]> = {
  Criado: ['Rascunho', 'Pronto', 'Cancelado'],
  Rascunho: ['Rascunho', 'Criado', 'Pronto', 'Cancelado'],
  Pronto: [],
  Cancelado: [],
}
const FINAL_LABEL: Partial<Record<MockStatus, string>> = { Pronto: 'já servido', Cancelado: 'cancelado' }
const STATUS_LABEL: Record<MockStatus, string> = { Rascunho: 'rascunho', Criado: 'em produção', Pronto: 'servido', Cancelado: 'cancelado' }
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

const chaveFechamento = (mesaId: string, nome: string) => `${mesaId}|${nome.toLowerCase()}`

// A comanda is closed for an order if it was closed at/after the order was placed.
function comFechamento(pedido: PedidoGuardado, closures = carregarFechamentos()) {
  const closedAt = closures[chaveFechamento(pedido.mesaId, pedido.nomeCliente)]
  const comandaFechada = Boolean(closedAt) && new Date(pedido.criadoEm).getTime() <= new Date(closedAt).getTime()
  return { ...pedido, comandaFechada }
}

const MOCK_TOKEN = 'mock-kitchen-jwt'

function isAuthed(request: Request): boolean {
  return request.headers.get('Authorization') === `Bearer ${MOCK_TOKEN}`
}

// Same order of checks as OrderService: dish exists, then dish is active (spec 003, CA-09).
function resolverItens(itens: ItemPedidoEntrada[]) {
  const resolved: PedidoGuardado['itens'] = []
  for (const it of itens) {
    const prato = mockPratos.find((d) => d.id === it.pratoId)
    if (!prato) return problems.notFound('O prato informado não existe.')
    if (!prato.ativo) return problems.businessRule(`O prato ${prato.nome} não está disponível.`)
    const existing = resolved.find((r) => r.pratoId === prato.id)
    if (existing) {
      // Repeated dishes merge into one item (001/RN-04).
      existing.quantidade += it.quantidade ?? 0
      if (it.observacao) existing.observacao = it.observacao
    } else {
      resolved.push({ pratoId: prato.id, nomePrato: prato.nome, preco: prato.preco, quantidade: it.quantidade ?? 0, observacao: it.observacao ?? '' })
    }
  }
  return resolved
}

// Kitchen-only dish and table writes: validated like the server, echoed back (no screen keeps them).
function echoDish(id: string, body: Record<string, unknown>) {
  const now = new Date().toISOString()
  return { ...body, id, nome: String(body.nome).trim(), ativo: true, criadoEm: now, atualizadoEm: now }
}

function echoTable(id: string, body: { nome?: string }) {
  const now = new Date().toISOString()
  return { id, nome: String(body.nome).trim(), ativo: true, criadoEm: now, atualizadoEm: now }
}

// Audit trail as the API would have it (ADR 0027): one INSERT per order (author = comanda name) and, when the kitchen
// moved it, an UPDATE of Status by "admin". Newest first, filtered by table and paged like GET /api/audit.
function mockAuditEntries() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
  const entries = carregarPedidos().flatMap((o) => {
    const row = { Id: o.id, MesaId: o.mesaId, NomeCliente: o.nomeCliente, Status: 'Criado' }
    const created = {
      table: 'Pedidos', operation: 'INSERT', rowId: o.id, changedFields: [], oldValues: null,
      newValues: JSON.stringify(row), author: o.nomeCliente, frontendUrl: `${origin}/cardapio`, requestId: null, createdAt: o.criadoEm,
    }
    if (o.status === 'Criado') return [created]
    const updated = {
      ...created, operation: 'UPDATE', changedFields: ['Status'], oldValues: JSON.stringify(row),
      newValues: JSON.stringify({ ...row, Status: o.status }), author: 'admin', frontendUrl: `${origin}/producao`, createdAt: o.atualizadoEm,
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
  http.get('/api/prato', ({ request }) =>
    HttpResponse.json(new URL(request.url).searchParams.get('ativos') === 'true' ? mockPratos.filter((d) => d.ativo) : mockPratos),
  ),
  http.get('/api/mesa', () => HttpResponse.json(mockMesas)),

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

  http.post('/api/prato', async ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as Record<string, unknown>
    const errors = validarPrato(body)
    if (hasErrors(errors)) return problems.validation(errors)
    return HttpResponse.json(echoDish(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/prato/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as Record<string, unknown>
    const errors = validarPrato(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockPratos.some((d) => d.id === params.id)) return problems.notFound('Prato não encontrado.')
    return HttpResponse.json(echoDish(String(params.id), body))
  }),

  http.post('/api/mesa', async ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { nome?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    return HttpResponse.json(echoTable(crypto.randomUUID(), body), { status: 201 })
  }),

  http.put('/api/mesa/:id', async ({ request, params }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const body = (await request.json()) as { nome?: string }
    const errors = validarMesa(body)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockMesas.some((t) => t.id === params.id)) return problems.notFound('Mesa não encontrada.')
    return HttpResponse.json(echoTable(String(params.id), body))
  }),

  http.post('/api/pedido', async ({ request }) => {
    const body = (await request.json()) as { mesaId: string; nomeCliente: string; itens: ItemPedidoEntrada[] }
    const errors = validarCriarPedido(body)
    if (hasErrors(errors)) return problems.validation(errors)
    const mesa = mockMesas.find((t) => t.id === body.mesaId)
    if (!mesa) return problems.notFound('A mesa informada não existe.')
    const itens = resolverItens(body.itens)
    if (!Array.isArray(itens)) return itens
    const now = new Date().toISOString()
    const pedido: PedidoGuardado = {
      id: crypto.randomUUID(),
      mesaId: body.mesaId,
      nomeMesa: mesa.nome,
      nomeCliente: body.nomeCliente.trim(),
      itens,
      status: 'Criado',
      criadoEm: now,
      atualizadoEm: now,
    }
    const list = carregarPedidos()
    list.push(pedido)
    salvarPedidos(list)
    const tokenDono = crypto.randomUUID()
    localStorage.setItem(OWNER_KEY, JSON.stringify({ ...loadOwnerTokens(), [pedido.id]: tokenDono }))
    return HttpResponse.json({ ...pedido, comandaFechada: false, tokenDono }, { status: 201 })
  }),

  // Public: close (settle) a comanda so it leaves the active tabs.
  http.post('/api/pedido/comanda/fechar', async ({ request }) => {
    const { mesaId, nomeCliente } = (await request.json()) as {
      mesaId: string
      nomeCliente: string
    }
    const errors = validarComanda('mesaId', 'nomeCliente', mesaId, nomeCliente)
    if (hasErrors(errors)) return problems.validation(errors)
    if (!mockMesas.some((t) => t.id === mesaId)) return problems.notFound('A mesa informada não existe.')
    const closures = carregarFechamentos()
    closures[chaveFechamento(mesaId, nomeCliente.trim())] = new Date().toISOString()
    salvarFechamentos(closures)
    return new HttpResponse(null, { status: 204 })
  }),

  // Kitchen board — requires the admin token.
  http.get('/api/pedido', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const closures = carregarFechamentos()
    // Same bound as the API (spec 020): in progress at any age, finished in the last 24 h, newest first, up to 500.
    const since = Date.now() - 24 * 60 * 60 * 1000
    const visible = carregarPedidos()
      .filter((o) => !['Pronto', 'Cancelado'].includes(o.status) || Date.parse(o.atualizadoEm) >= since)
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
      .slice(0, 500)
    return HttpResponse.json(visible.map((o) => comFechamento(o, closures)))
  }),

  http.patch('/api/pedido/:id/status', async ({ request, params }) => {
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
    pedido.atualizadoEm = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch('/api/pedido/:id/cancelar', ({ request, params }) => {
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    if (!mayChange(request, pedido.id)) return problems.forbidden(FORBIDDEN)
    if (!MOVES[pedido.status].includes('Cancelado'))
      return problems.businessRule(`Um pedido ${FINAL_LABEL[pedido.status]} não pode ser cancelado.`)
    pedido.status = 'Cancelado'
    pedido.atualizadoEm = new Date().toISOString()
    salvarPedidos(list)
    return new HttpResponse(null, { status: 204 })
  }),

  // Comanda must be registered before the :id route (MSW matches top-down).
  http.get('/api/pedido/comanda', ({ request }) => {
    const url = new URL(request.url)
    const mesaId = url.searchParams.get('mesaId')
    const rawCustomer = url.searchParams.get('cliente') ?? ''
    const errors = validarComanda('mesaId', 'cliente', mesaId, rawCustomer)
    if (hasErrors(errors)) return problems.validation(errors)
    const customer = rawCustomer.toLowerCase()
    const closures = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.mesaId === mesaId && o.nomeCliente.toLowerCase() === customer)
      .map((o) => comFechamento(o, closures))
    return HttpResponse.json(list)
  }),

  http.get('/api/pedido/mesa/:mesaId', ({ params }) => {
    const closures = carregarFechamentos()
    const list = carregarPedidos()
      .filter((o) => o.mesaId === params.mesaId)
      .map((o) => comFechamento(o, closures))
    return HttpResponse.json(list)
  }),

  http.put('/api/pedido/:id', async ({ request, params }) => {
    const body = (await request.json()) as { itens: ItemPedidoEntrada[] }
    const errors = validarAtualizarPedido(body)
    if (hasErrors(errors)) return problems.validation(errors)
    const list = carregarPedidos()
    const pedido = list.find((o) => o.id === params.id)
    if (!pedido) return problems.notFound('Pedido não encontrado.')
    if (!mayChange(request, pedido.id)) return problems.forbidden(FORBIDDEN)
    if (!MOVES[pedido.status].includes('Rascunho'))
      return problems.businessRule(`Um pedido ${FINAL_LABEL[pedido.status]} não pode mais ser alterado.`)
    const itens = resolverItens(body.itens)
    if (!Array.isArray(itens)) return itens
    pedido.itens = itens
    pedido.status = 'Rascunho'
    pedido.atualizadoEm = new Date().toISOString()
    salvarPedidos(list)
    return HttpResponse.json({ ...pedido, comandaFechada: false })
  }),

  // Spec 025: open comandas with no order for `horas` (same rule as PedidoService.ListarComandasEsquecidasAsync).
  http.get('/api/pedido/comandas/esquecidas', ({ request }) => {
    if (!isAuthed(request)) return problems.unauthorized()
    const horas = Number(new URL(request.url).searchParams.get('horas') ?? 6)
    if (!(horas >= 1 && horas <= 72)) return problems.validation({ horas: ['As horas vão de 1 a 72.'] })
    const cutoff = Date.now() - horas * 3_600_000
    const closures = carregarFechamentos()
    // Same as the API: a comanda is table + name ignoring case, and only orders after its last closing count.
    const groups = new Map<string, { mesaId: string; nomeMesa: string; nomeCliente: string; ultimoPedidoEm: string; pedidos: number }>()
    for (const o of carregarPedidos()) {
      const key = chaveFechamento(o.mesaId, o.nomeCliente)
      if (closures[key] && o.criadoEm <= closures[key]) continue
      const g = groups.get(key) ?? { mesaId: o.mesaId, nomeMesa: o.nomeMesa, nomeCliente: o.nomeCliente, ultimoPedidoEm: o.criadoEm, pedidos: 0 }
      g.pedidos++
      if (o.criadoEm >= g.ultimoPedidoEm) {
        g.ultimoPedidoEm = o.criadoEm
        g.nomeCliente = o.nomeCliente
      }
      groups.set(key, g)
    }
    const idle = [...groups.values()]
      .filter((g) => Date.parse(g.ultimoPedidoEm) < cutoff)
      .sort((a, b) => a.ultimoPedidoEm.localeCompare(b.ultimoPedidoEm))
    return HttpResponse.json(idle)
  }),

  http.get('/api/pedido/:id', ({ params }) => {
    const pedido = carregarPedidos().find((o) => o.id === params.id)
    if (!pedido) return problems.notFound()
    return HttpResponse.json(comFechamento(pedido))
  }),
]
