// Shapes the API returns (its JSON contract), shared by the entities and the MSW mocks. They live in shared because
// both sides need them and a lower layer may not import an entity (ADR 0011, spec 022).

export type CategoriaPrato = 'Entradas' | 'Hamburgueres' | 'Saladas' | 'Bebidas' | 'Sobremesas'

export interface Prato {
  id: string
  nome: string
  descricao: string
  preco: number
  categoria: CategoriaPrato
  ativo: boolean
  criadoEm: string
  atualizadoEm: string
}

export interface Mesa {
  id: string
  nome: string
  ativo: boolean
  criadoEm: string
  atualizadoEm: string
}
