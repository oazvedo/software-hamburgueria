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

const categorias = ['Entradas', 'Hamburgueres', 'Saladas', 'Bebidas', 'Sobremesas']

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

function tableChosen(errors: Errors, field: string, value: unknown) {
  if (!value) add(errors, field, 'Escolha uma mesa.')
}

export interface ItemPedidoEntrada {
  pratoId?: string
  quantidade?: number
  observacao?: string | null
}

function orderItems(errors: Errors, itens: ItemPedidoEntrada[] | undefined) {
  if (!itens || itens.length === 0) {
    add(errors, 'itens', 'O pedido precisa de pelo menos um item.')
    return
  }
  const totals = new Map<string, number>()
  itens.forEach((item, i) => {
    const n = i + 1
    const path = `itens[${i}]`
    const quantidade = item.quantidade ?? 0
    if (!item.pratoId) add(errors, `${path}.pratoId`, `Escolha o prato do item ${n}.`)
    if (quantidade < limits.quantidadeItemMin || quantidade > limits.quantidadeItemMax) {
      add(errors, `${path}.quantidade`, `A quantidade do item ${n} vai de ${limits.quantidadeItemMin} a ${limits.quantidadeItemMax}.`)
    } else if (item.pratoId) {
      const total = (totals.get(item.pratoId) ?? 0) + quantidade
      totals.set(item.pratoId, total)
      if (total > limits.quantidadeItemMax) {
        add(errors, `${path}.quantidade`, `O prato do item ${n} passa de ${limits.quantidadeItemMax} unidades somando as repetições.`)
      }
    }
    if ((item.observacao?.length ?? 0) > limits.observacaoItem) {
      add(errors, `${path}.observacao`, `A observação do item ${n} pode ter no máximo ${limits.observacaoItem} caracteres.`)
    }
  })
}

export function validarCriarPedido(body: { mesaId?: string; nomeCliente?: string; itens?: ItemPedidoEntrada[] }): Errors {
  const errors: Errors = {}
  tableChosen(errors, 'mesaId', body.mesaId)
  comandaName(errors, 'nomeCliente', body.nomeCliente)
  orderItems(errors, body.itens)
  return errors
}

export function validarAtualizarPedido(body: { itens?: ItemPedidoEntrada[] }): Errors {
  const errors: Errors = {}
  orderItems(errors, body.itens)
  return errors
}

export function validarComanda(tableField: string, nameField: string, tableId: unknown, name: unknown): Errors {
  const errors: Errors = {}
  tableChosen(errors, tableField, tableId)
  comandaName(errors, nameField, name)
  return errors
}

export function validarPrato(body: { nome?: string; descricao?: string; preco?: number; categoria?: string }): Errors {
  const errors: Errors = {}
  requiredTrimmed(
    errors,
    'nome',
    body.nome,
    limits.nomePrato,
    'Informe o nome do prato.',
    `O nome do prato pode ter no máximo ${limits.nomePrato} caracteres.`,
  )
  if ((body.descricao?.length ?? 0) > limits.descricaoPrato) {
    add(errors, 'descricao', `A descrição do prato pode ter no máximo ${limits.descricaoPrato} caracteres.`)
  }
  if (!(typeof body.preco === 'number' && body.preco > 0)) {
    add(errors, 'preco', 'O preço do prato precisa ser maior que zero.')
  } else if (Math.abs(body.preco * 100 - Math.round(body.preco * 100)) > 1e-6 || body.preco >= 1e8) {
    // Same as the API's numeric(10,2) rule (spec 016): at most 2 decimal places, up to 99.999.999,99.
    add(errors, 'preco', 'O preço do prato vai até 99.999.999,99, com no máximo 2 casas decimais.')
  }
  if (!categorias.includes(body.categoria ?? '')) add(errors, 'categoria', 'Escolha uma categoria do cardápio.')
  return errors
}

export function validarMesa(body: { nome?: string }): Errors {
  const errors: Errors = {}
  requiredTrimmed(
    errors,
    'nome',
    body.nome,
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
  forbidden: 'Seu login não tem permissão para isso.',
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
  forbidden: (detail: string) =>
    problem({ type: problemTypes.forbidden, title: titles.forbidden, status: 403, detail }),
}

export const hasErrors = (errors: Errors) => Object.keys(errors).length > 0
