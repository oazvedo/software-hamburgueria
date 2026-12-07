import type { CategoriaPrato } from '@/entities/prato/model/types'

export interface CategoriaMeta {
  category: CategoriaPrato
  slug: string
  label: string
  short: string
  tagline: string
  icon: string
}

// Satirical dev-themed mapping over the backend Category enum.
export const CATEGORIA_META: Record<CategoriaPrato, CategoriaMeta> = {
  Starters: {
    category: 'Starters',
    slug: 'estagiarios',
    label: 'Estagiários',
    short: 'Setup',
    tagline: 'Entradas: baratos, em grande quantidade e servem pra tudo',
    icon: '🐣',
  },
  Hamburgers: {
    category: 'Hamburgers',
    slug: 'principais',
    label: 'Monolitos & Microserviços',
    short: 'Build',
    tagline: 'Pratos principais: builds pesados que resolvem o problema',
    icon: '🏗️',
  },
  Salads: {
    category: 'Salads',
    slug: 'clean-code',
    label: 'Clean Code',
    short: 'Refactor',
    tagline: 'Saladas: leves, limpas, bem indentadas e sem gambiarra',
    icon: '✨',
  },
  Drinks: {
    category: 'Drinks',
    slug: 'bar',
    label: 'Combustível',
    short: 'Runtime',
    tagline: 'Chopp por senioridade e cafeína pra manter a stack de pé',
    icon: '⚡',
  },
  Dessert: {
    category: 'Dessert',
    slug: 'deploy',
    label: 'Deploy em Produção',
    short: 'Deploy',
    tagline: 'Sobremesas: a recompensa doce depois do merge',
    icon: '🚀',
  },
}

export const CATEGORIA_ORDEM: CategoriaPrato[] = [
  'Starters',
  'Hamburgers',
  'Salads',
  'Drinks',
  'Dessert',
]
