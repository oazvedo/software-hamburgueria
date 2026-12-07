export type CategoriaPrato = 'Starters' | 'Hamburgers' | 'Salads' | 'Drinks' | 'Dessert'

export interface Prato {
  id: string
  name: string
  description: string
  price: number
  category: CategoriaPrato
  isActive: boolean
  createdAt: string
  updatedAt: string
}
