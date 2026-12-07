import { useQuery } from '@tanstack/react-query'
import { httpClient } from '@/shared/api/httpClient'
import { queryKeys } from '@/shared/api/queryKeys'
import type { Prato } from '@/entities/prato/model/types'

// Port: the dish catalog (GET /api/prato). The public menu asks only for active dishes (spec 024).
export async function listarPratos(onlyActive = false): Promise<Prato[]> {
  const { data } = await httpClient.get<Prato[]>('/api/prato', onlyActive ? { params: { ativos: true } } : undefined)
  return data
}

export function usePratos({ onlyActive = false }: { onlyActive?: boolean } = {}) {
  return useQuery({ queryKey: [...queryKeys.pratos, onlyActive ? 'active' : 'all'], queryFn: () => listarPratos(onlyActive) })
}
