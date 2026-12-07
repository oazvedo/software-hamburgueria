import { useEffect } from 'react'
import { useMesas } from '@/entities/mesa'
import { usePedidoStore } from '@/entities/pedido'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/shared/ui/shadcn'

export function SelectMesa() {
  const { data: mesas, isLoading } = useMesas()
  const tableId = usePedidoStore((s) => s.tableId)
  const setTable = usePedidoStore((s) => s.setTable)

  // Self-heal a stale/persisted tableId that no longer exists in the current
  // table list (e.g. a mock id like "t1" left over after switching to the real
  // backend), which would otherwise fail the CreateOrderDto Guid binding (400).
  useEffect(() => {
    if (mesas && tableId && !mesas.some((t) => t.id === tableId)) {
      setTable(null)
    }
  }, [mesas, tableId, setTable])

  if (isLoading) return <Spinner className="size-4" />

  return (
    <Select value={tableId ?? ''} onValueChange={(v) => setTable(v || null)}>
      <SelectTrigger size="sm" className="min-w-[150px]">
        <SelectValue placeholder="selecione a mesa…" />
      </SelectTrigger>
      <SelectContent>
        {mesas?.map((t) => (
          <SelectItem key={t.id} value={t.id}>
            {t.tableName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
