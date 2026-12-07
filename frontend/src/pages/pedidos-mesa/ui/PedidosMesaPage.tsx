import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Lock, Users } from 'lucide-react'
import { Header } from '@/widgets/header'
import { PedidoCard, comandaEstaFechada, isTerminal, totalPedido, usePedidosMesa } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'
import { Button, Spinner } from '@/shared/ui/shadcn'
import { formatCurrency } from '@/shared/lib/formatCurrency'
import { cn } from '@/shared/lib/cn'

interface ComandaGroup {
  customerName: string
  pedidos: PedidoResposta[]
  total: number
  inProduction: number
  closed: boolean
}

function groupByComanda(pedidos: PedidoResposta[]): ComandaGroup[] {
  const map = new Map<string, PedidoResposta[]>()
  for (const pedido of pedidos) {
    const list = map.get(pedido.customerName) ?? []
    list.push(pedido)
    map.set(pedido.customerName, list)
  }
  return [...map.entries()].map(([customerName, list]) => {
    const sorted = [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    return {
      customerName,
      pedidos: sorted,
      total: sorted.reduce((sum, o) => sum + totalPedido(o), 0),
      inProduction: sorted.filter((o) => !isTerminal(o.status)).length,
      closed: comandaEstaFechada(sorted),
    }
  })
}

export function PedidosMesaPage() {
  const { tableId } = useParams<{ tableId: string }>()
  const { data: pedidos, isLoading, isFetching } = usePedidosMesa(tableId)

  const groups = groupByComanda(pedidos ?? [])
  const grandTotal = groups.reduce((sum, g) => sum + g.total, 0)
  const tableName = pedidos?.[0]?.tableName
  const totalInProduction = groups.reduce((sum, g) => sum + g.inProduction, 0)

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <Users className="size-3.5" />
              mesa
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {tableName ?? 'Mesa'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {groups.length} {groups.length === 1 ? 'comanda' : 'comandas'}
            </p>
          </div>
          {totalInProduction > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <span className={cn('size-1.5 rounded-full bg-brand', isFetching && 'animate-pulse')} />
              {totalInProduction} em produção
            </span>
          )}
        </div>

        {isLoading && (
          <div className="flex justify-center p-16">
            <Spinner className="size-7" />
          </div>
        )}

        {!isLoading && groups.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="text-sm text-muted-foreground">Nenhum pedido nesta mesa ainda.</p>
          </div>
        )}

        {groups.length > 0 && (
          <>
            <div className="mb-6 flex items-center justify-between rounded-lg border border-border bg-secondary/40 px-4 py-3">
              <span className="text-sm text-muted-foreground">total da mesa</span>
              <span className="font-mono text-lg font-semibold text-foreground">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <div className="flex flex-col gap-8">
              {groups.map((group) => (
                <section key={group.customerName}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/comanda/${tableId}/${encodeURIComponent(group.customerName)}`}
                        className="group inline-flex items-center gap-1.5"
                      >
                        <h2 className="font-semibold text-foreground group-hover:underline">
                          {group.customerName}
                        </h2>
                        <ChevronRight className="size-4 text-muted-foreground" />
                        <span className="font-mono text-xs text-muted-foreground">
                          {group.pedidos.length} {group.pedidos.length === 1 ? 'pedido' : 'pedidos'}
                        </span>
                      </Link>
                      {group.closed && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                          <Lock className="size-3" />
                          Fechada
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {formatCurrency(group.total)}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-3">
                    {group.pedidos.map((pedido) => (
                      <li key={pedido.id}>
                        <PedidoCard pedido={pedido} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="mt-8 flex justify-center">
              <Button asChild variant="outline">
                <Link to="/cardapio">
                  <ArrowLeft />
                  Voltar ao cardápio
                </Link>
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
