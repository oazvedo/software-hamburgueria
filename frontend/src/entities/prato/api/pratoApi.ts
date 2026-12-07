import { useQuery } from '@tanstack/react-query'
import { httpClient } from '@/shared/api/httpClient'
import { queryKeys } from '@/shared/api/queryKeys'
import type { Prato } from '@/entities/prato/model/types'

// Port: fetches the full dish catalog from the backend (GET /api/dish).
export async function listarPratos(): Promise<Prato[]> {
  const { data } = await httpClient.get<Prato[]>('/api/dish')
  return data
}

export function usePratos() {
  return useQuery({ queryKey: queryKeys.pratos, queryFn: listarPratos })
}
