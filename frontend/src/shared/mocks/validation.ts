import { HttpResponse } from 'msw'
import type { ApiProblem } from '@/shared/api/problem'
import { problemTypes } from '@/shared/api/problem'

// Same rules and messages as the server validators (backend Application/Validators, ADR 0021).
// Keep both in sync: validation.test.ts repeats the server's test cases (ADR 0013).
export const limits = {
  nomeCliente: 60,
  observacaoItem: 200,
  quantidadeItemMin: 1,
  quantidadeItemMax: 20,
  nomePrato: 200,
  descricaoPrato: 1000,
  nomeMesa: 100,
} as const

const categories = ['Starters', 'Hamburgers', 'Salads', 'Drinks', 'Dessert']

type Errors = Record<string, string[]>

function add(errors: Errors, field: string, message: string) {
  errors[field] = [...(errors[field] ?? []), message]
}

function requiredTrimmed(errors: Errors, field: string, value: unknown, max: number, empty: string, tooLong: string) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) add(errors, field, empty)
  else if (text.length > max) add(errors, field, tooLong)
}

function comandaName(errors: Errors, field: string, value: unknown) {
  requiredTrimmed(
    errors,
    field,
    value,
    limits.nomeCliente,
    'Informe o nome da comanda.',
    `O nome da comanda pode ter no máximo ${limits.nomeCliente} caracteres.`,
  )
}

function mesaEscolhida(errors: Errors, field: string, value: unknown) {
  if (!value) add(errors, field, 'Escolha uma mesa.')
}

export interface ItemPedidoEntrada {
  dishId?: string
  quantity?: number
  notes?: string | null
}

function itensPedido(errors: Errors, items: ItemPedidoEntrada[] | undefined) {
  if (!items || items.length === 0) {
    add(errors, 'items', 'O pedido precisa de pelo menos um item.')
    return
  }
  const totals = new Map<string, number>()
  items.forEach((item, i) => {
    const n = i + 1
    const path = `items[${i}]`
    const quantity = item.quantity ?? 0
    if (!item.dishId) add(errors, `${path}.dishId`, `Escolha o prato do item ${n}.`)
    if (quantity < limits.quantidadeItemMin || quantity > limits.quantidadeItemMax) {
      add(errors, `${path}.quantity`, `A quantidade do item ${n} vai de ${limits.quantidadeItemMin} a ${limits.quantidadeItemMax}.`)
    } else if (item.dishId) {
      const total = (totals.get(item.dishId) ?? 0) + quantity
      totals.set(item.dishId, total)
      if (total > limits.quantidadeItemMax) {
        add(errors, `${path}.quantity`, `O prato do item ${n} passa de ${limits.quantidadeItemMax} unidades somando as repetições.`)
      }
    }
    if ((item.notes?.length ?? 0) > limits.observacaoItem) {
      add(errors, `${path}.notes`, `A observação do item ${n} pode ter no máximo ${limits.observacaoItem} caracteres.`)
    }
  })
}

export function validarCriarPedido(body: { tableId?: string; customerName?: string; items?: ItemPedidoEntrada[] }): Errors {
  const errors: Errors = {}
  mesaEscolhida(errors, 'tableId', body.tableId)
  comandaName(errors, 'customerName', body.customerName)
  itensPedido(errors, body.items)
  return errors
}

export function validarAtualizarPedido(body: { items?: ItemPedidoEntrada[] }): Errors {
  const errors: Errors = {}
  itensPedido(errors, body.items)
  return errors
}

export function validarComanda(campoMesa: string, nameField: string, tableId: unknown, name: unknown): Errors {
  const errors: Errors = {}
  mesaEscolhida(errors, campoMesa, tableId)
  comandaName(errors, nameField, name)
  return errors
}

export function validarPrato(body: { name?: string; description?: string; price?: number; category?: string }): Errors {
  const errors: Errors = {}
  requiredTrimmed(
    errors,
    'name',
    body.name,
    limits.nomePrato,
    'Informe o nome do prato.',
    `O nome do prato pode ter no máximo ${limits.nomePrato} caracteres.`,
  )
  if ((body.description?.length ?? 0) > limits.descricaoPrato) {
    add(errors, 'description', `A descrição do prato pode ter no máximo ${limits.descricaoPrato} caracteres.`)
  }
  if (!(typeof body.price === 'number' && body.price > 0)) {
    add(errors, 'price', 'O preço do prato precisa ser maior que zero.')
  }
  if (!categories.includes(body.category ?? '')) add(errors, 'category', 'Escolha uma categoria do cardápio.')
  return errors
}

export function validarMesa(body: { tableName?: string }): Errors {
  const errors: Errors = {}
  requiredTrimmed(
    errors,
    'tableName',
    body.tableName,
    limits.nomeMesa,
    'Informe o nome da mesa.',
    `O nome da mesa pode ter no máximo ${limits.nomeMesa} caracteres.`,
  )
  return errors
}

// ---- ProblemDetails responses (ADR 0022)

const titles = {
  validation: 'Alguns dados não passaram na checagem.',
  businessRule: 'O restaurante não aceitou essa ação.',
  notFound: 'Não encontramos o que você pediu.',
  unauthorized: 'Faça login na cozinha para continuar.',
  invalidCredentials: 'Usuário ou senha inválidos.',
} as const

function problem(body: Omit<ApiProblem, 'traceId'>) {
  return HttpResponse.json({ ...body, traceId: `mock-${crypto.randomUUID()}` } satisfies ApiProblem, {
    status: body.status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

export const problems = {
  validation: (errors: Errors) =>
    problem({ type: problemTypes.validation, title: titles.validation, status: 400, errors }),
  businessRule: (detail: string) =>
    problem({ type: problemTypes.businessRule, title: titles.businessRule, status: 400, detail }),
  notFound: (detail?: string) =>
    problem({ type: problemTypes.notFound, title: titles.notFound, status: 404, ...(detail ? { detail } : {}) }),
  unauthorized: (title: string = titles.unauthorized) =>
    problem({ type: problemTypes.unauthorized, title, status: 401 }),
  invalidCredentials: () => problems.unauthorized(titles.invalidCredentials),
}

export const hasErrors = (errors: Errors) => Object.keys(errors).length > 0
