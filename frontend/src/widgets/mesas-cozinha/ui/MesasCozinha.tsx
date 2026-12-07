import { Lock } from 'lucide-react'
import { ObservacaoItem, StatusBadge, comandaEstaFechada, estaFinalizado, totalPedido, rotuloEspera } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'
import { useFecharComanda } from '@/features/fechar-comanda'
import { AcoesPedido } from '@/features/gerenciar-pedido'
import { DataText } from '@/shared/ui/atoms'
import { Button } from '@/shared/ui/shadcn'
import { formatCurrency } from '@/shared/lib/formatCurrency'

interface ComandaGroup {
  customerName: string
  pedidos: PedidoResposta[]
  total: number
  active: number
  closed: boolean
}
interface TableGroup {
  tableId: string
  tableName: string
  comandas: ComandaGroup[]
  total: number
}

function groupByTable(pedidos: PedidoResposta[]): TableGroup[] {
  const mesas = new Map<string, PedidoResposta[]>()
  for (const o of pedidos) {
    const list = mesas.get(o.mesaId) ?? []
    list.push(o)
    mesas.set(o.mesaId, list)
  }

  return [...mesas.values()]
    .map((pedidosMesa) => {
      const comandaMap = new Map<string, PedidoResposta[]>()
      for (const o of pedidosMesa) {
        const list = comandaMap.get(o.nomeCliente) ?? []
        list.push(o)
        comandaMap.set(o.nomeCliente, list)
      }
      const comandas: ComandaGroup[] = [...comandaMap.entries()].map(([customerName, list]) => ({
        customerName,
        pedidos: list.sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime()),
        total: list.reduce((s, o) => s + totalPedido(o), 0),
        active: list.filter((o) => !estaFinalizado(o.status)).length,
        closed: comandaEstaFechada(list),
      }))
      return {
        tableId: pedidosMesa[0].mesaId,
        tableName: pedidosMesa[0].nomeMesa,
        comandas,
        total: comandas.reduce((s, c) => s + c.total, 0),
      }
    })
    .sort((a, b) => a.tableName.localeCompare(b.tableName))
}

function OrderRow({ pedido }: { pedido: PedidoResposta }) {
  const active = !estaFinalizado(pedido.status)
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <DataText className="text-xs text-muted-foreground">
          order/<span className="text-foreground">{pedido.id.slice(0, 8)}</span>
          <span className="mx-2">·</span>
          {rotuloEspera(pedido.criadoEm)}
        </DataText>
        {/* The badge keeps its one line on narrow screens; the id/time line wraps instead. */}
        <span className="shrink-0">
          <StatusBadge status={pedido.status} />
        </span>
      </div>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {pedido.itens.map((item) => (
          <li key={item.pratoId}>
            <span className="text-foreground">
              <DataText className="text-muted-foreground">{item.quantidade}×</DataText> {item.nomePrato}
            </span>
            {item.observacao && <ObservacaoItem notes={item.observacao} inline className="font-medium text-brand" />}
          </li>
        ))}
      </ul>
      {active && <AcoesPedido pedido={pedido} className="mt-3" />}
    </div>
  )
}

function TableCard({ mesa }: { mesa: TableGroup }) {
  const close = useFecharComanda()
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-3">
        <h3 className="font-semibold text-foreground">{mesa.tableName}</h3>
        <span className="text-xs text-muted-foreground">
          <DataText>{mesa.comandas.length}</DataText> {mesa.comandas.length === 1 ? 'comanda' : 'comandas'} ·{' '}
          <DataText>{formatCurrency(mesa.total)}</DataText>
        </span>
      </div>

      <div className="flex flex-col gap-4">
        {mesa.comandas.map((comanda) => (
          <div key={comanda.customerName}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-medium text-foreground">
                {comanda.customerName}
                {comanda.closed ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">
                    <Lock className="size-3" />
                    Fechada
                  </span>
                ) : (
                  comanda.active > 0 && (
                    <span className="text-xs text-brand">
                      <DataText>{comanda.active}</DataText> em produção
                    </span>
                  )
                )}
              </p>
              <div className="flex items-center gap-2">
                <DataText className="text-xs text-muted-foreground">{formatCurrency(comanda.total)}</DataText>
                {!comanda.closed && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={close.isPending}
                    onClick={() =>
                      close.mutate({ tableId: mesa.tableId, customerName: comanda.customerName })
                    }
                  >
                    <Lock />
                    Fechar
                  </Button>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {comanda.pedidos.map((pedido) => (
                <OrderRow key={pedido.id} pedido={pedido} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** The kitchen's per-table view: each table, its comandas and their orders. */
export function MesasCozinha({ pedidos }: { pedidos: PedidoResposta[] }) {
  const mesas = groupByTable(pedidos)
  if (mesas.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nenhuma comanda aberta.
      </p>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {mesas.map((mesa) => (
        <TableCard key={mesa.tableId} mesa={mesa} />
      ))}
    </div>
  )
}
