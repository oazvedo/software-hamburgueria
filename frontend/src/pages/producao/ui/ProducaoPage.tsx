import { useState } from 'react'
import { Check, ChefHat, Lock, LogOut, X } from 'lucide-react'
import { LoginForm, useAuthStore } from '@/features/auth'
import { useGerenciarPedido } from '@/features/gerenciar-pedido'
import { useFecharComanda } from '@/features/fechar-comanda'
import { ObservacaoItem, StatusBadge, comandaEstaFechada, isTerminal, totalPedido, useTodosPedidos } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'
import { DataText } from '@/shared/ui/atoms'
import { Button, Spinner } from '@/shared/ui/shadcn'
import { formatCurrency } from '@/shared/lib/formatCurrency'
import { cn } from '@/shared/lib/cn'

function KitchenTopBar({ onLogout }: { onLogout?: () => void }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-6 py-3">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <ChefHat className="size-5 text-brand" />
          Produção
          {/* EXCEÇÃO ao ruido-scan/code-crumb: rótulo de seção em forma de comentário, identidade dev do produto (spec 006, RN-02) */}
          <span className="font-mono text-xs font-normal text-muted-foreground">// cozinha</span>
        </div>
        {onLogout && (
          <Button size="sm" variant="ghost" onClick={onLogout}>
            <LogOut />
            Sair
          </Button>
        )}
      </div>
    </header>
  )
}

function waitingLabel(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'agora há pouco'
  if (mins === 1) return 'há 1 min'
  return `há ${mins} min`
}

/** Finalizar / Cancelar buttons, reused across queue + table views. */
function AcoesPedido({ pedido, className }: { pedido: PedidoResposta; className?: string }) {
  const { finish, cancel } = useGerenciarPedido()
  const busy =
    (finish.isPending && finish.variables === pedido.id) ||
    (cancel.isPending && cancel.variables === pedido.id)

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button size="sm" className="flex-1" disabled={busy} onClick={() => finish.mutate(pedido.id)}>
        <Check />
        Finalizar
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => cancel.mutate(pedido.id)}>
        <X />
        Cancelar
      </Button>
    </div>
  )
}

function ActiveCard({ pedido }: { pedido: PedidoResposta }) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-foreground">{pedido.tableName}</p>
          <p className="text-sm text-muted-foreground">
            comanda <span className="text-foreground">{pedido.customerName}</span>
          </p>
        </div>
        <DataText className="text-xs text-muted-foreground">{waitingLabel(pedido.createdAt)}</DataText>
      </div>

      <ul className="my-4 flex flex-col gap-1.5 text-sm">
        {pedido.items.map((item) => (
          <li key={item.dishId}>
            <span className="text-foreground">
              <DataText className="text-muted-foreground">{item.quantity}×</DataText> {item.dishName}
            </span>
            {item.notes && <ObservacaoItem notes={item.notes} className="font-medium text-brand" />}
          </li>
        ))}
      </ul>

      <AcoesPedido pedido={pedido} className="mt-auto border-t border-border pt-3" />
    </div>
  )
}

function FinishedRow({ pedido }: { pedido: PedidoResposta }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/60 px-4 py-2.5 text-sm">
      <div className="min-w-0">
        <span className="text-foreground">{pedido.tableName}</span>
        <span className="mx-2 text-muted-foreground">·</span>
        <span className="text-muted-foreground">{pedido.customerName}</span>
      </div>
      <div className="flex items-center gap-3">
        <DataText className="text-xs text-muted-foreground">{formatCurrency(totalPedido(pedido))}</DataText>
        <StatusBadge status={pedido.status} />
      </div>
    </li>
  )
}

// ---- "Por mesa" grouped view ----

interface ComandaGroup {
  customerName: string
  pedidos: PedidoResposta[]
  total: number
  active: number
  closed: boolean
}
interface GrupoMesa {
  tableId: string
  tableName: string
  comandas: ComandaGroup[]
  total: number
}

function agruparPorMesa(pedidos: PedidoResposta[]): GrupoMesa[] {
  const mesas = new Map<string, PedidoResposta[]>()
  for (const o of pedidos) {
    const list = mesas.get(o.tableId) ?? []
    list.push(o)
    mesas.set(o.tableId, list)
  }

  return [...mesas.values()]
    .map((pedidosMesa) => {
      const comandaMap = new Map<string, PedidoResposta[]>()
      for (const o of pedidosMesa) {
        const list = comandaMap.get(o.customerName) ?? []
        list.push(o)
        comandaMap.set(o.customerName, list)
      }
      const comandas: ComandaGroup[] = [...comandaMap.entries()].map(([customerName, list]) => ({
        customerName,
        pedidos: list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
        total: list.reduce((s, o) => s + totalPedido(o), 0),
        active: list.filter((o) => !isTerminal(o.status)).length,
        closed: comandaEstaFechada(list),
      }))
      return {
        tableId: pedidosMesa[0].tableId,
        tableName: pedidosMesa[0].tableName,
        comandas,
        total: comandas.reduce((s, c) => s + c.total, 0),
      }
    })
    .sort((a, b) => a.tableName.localeCompare(b.tableName))
}

function LinhaPedido({ pedido }: { pedido: PedidoResposta }) {
  const active = !isTerminal(pedido.status)
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <DataText className="text-xs text-muted-foreground">
          order/<span className="text-foreground">{pedido.id.slice(0, 8)}</span>
          <span className="mx-2">·</span>
          {waitingLabel(pedido.createdAt)}
        </DataText>
        {/* The badge keeps its one line on narrow screens; the id/time line wraps instead. */}
        <span className="shrink-0">
          <StatusBadge status={pedido.status} />
        </span>
      </div>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {pedido.items.map((item) => (
          <li key={item.dishId}>
            <span className="text-foreground">
              <DataText className="text-muted-foreground">{item.quantity}×</DataText> {item.dishName}
            </span>
            {item.notes && <ObservacaoItem notes={item.notes} inline className="font-medium text-brand" />}
          </li>
        ))}
      </ul>
      {active && <AcoesPedido pedido={pedido} className="mt-3" />}
    </div>
  )
}

function MesaCard({ mesa }: { mesa: GrupoMesa }) {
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
                <LinhaPedido key={pedido.id} pedido={pedido} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ---- View toggle ----

type ViewMode = 'fila' | 'mesas'

function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const opt = (mode: ViewMode, label: string) => (
    <button
      type="button"
      onClick={() => onChange(mode)}
      className={cn(
        'rounded-md px-3 py-1 text-sm font-medium transition-colors',
        value === mode
          ? 'bg-background text-foreground shadow-xs'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )
  return (
    <div className="inline-flex rounded-lg border border-border bg-secondary/40 p-1">
      {opt('fila', 'Fila')}
      {opt('mesas', 'Por mesa')}
    </div>
  )
}

function KitchenBoard() {
  const logout = useAuthStore((s) => s.logout)
  const { data: pedidos, isLoading, isError } = useTodosPedidos(true)
  const [view, setView] = useState<ViewMode>('fila')

  const active = (pedidos ?? [])
    .filter((o) => !isTerminal(o.status))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  const finished = (pedidos ?? [])
    .filter((o) => isTerminal(o.status))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  const mesas = agruparPorMesa(pedidos ?? [])

  return (
    <div className="flex min-h-full flex-col">
      <KitchenTopBar onLogout={logout} />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-6 py-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-foreground">Pedidos</h1>
          <ViewToggle value={view} onChange={setView} />
        </div>

        {isLoading && (
          <div className="flex justify-center p-16">
            <Spinner className="size-7" />
          </div>
        )}

        {isError && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Não foi possível carregar os pedidos. Sua sessão pode ter expirado: saia e entre de novo.
          </p>
        )}

        {pedidos && view === 'fila' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
                Em produção
                <DataText className="text-sm font-normal text-muted-foreground">({active.length})</DataText>
              </h2>
              {active.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  Nenhum pedido na fila. A cozinha está em dia.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {active.map((pedido) => (
                    <ActiveCard key={pedido.id} pedido={pedido} />
                  ))}
                </div>
              )}
            </section>

            <aside>
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
                Finalizados
                <DataText className="text-sm font-normal text-muted-foreground">({finished.length})</DataText>
              </h2>
              {finished.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nada finalizado ainda.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {finished.map((pedido) => (
                    <FinishedRow key={pedido.id} pedido={pedido} />
                  ))}
                </ul>
              )}
            </aside>
          </div>
        )}

        {pedidos && view === 'mesas' && (
          <>
            {mesas.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                Nenhuma comanda aberta.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {mesas.map((mesa) => (
                  <MesaCard key={mesa.tableId} mesa={mesa} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export function ProducaoPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-full flex-col">
        <KitchenTopBar />
        <LoginForm />
      </div>
    )
  }

  return <KitchenBoard />
}
