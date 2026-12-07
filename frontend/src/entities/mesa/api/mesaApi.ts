import { useQuery } from '@tanstack/react-query'
import { httpClient } from '@/shared/api/httpClient'
import { queryKeys } from '@/shared/api/queryKeys'
import type { Mesa } from '@/entities/mesa/model/types'

export async function listarMesas(): Promise<Mesa[]> {
  const { data } = await httpClient.get<Mesa[]>('/api/table')
  return data
}

export function useMesas() {
  return useQuery({ queryKey: queryKeys.mesas, queryFn: listarMesas })
}
