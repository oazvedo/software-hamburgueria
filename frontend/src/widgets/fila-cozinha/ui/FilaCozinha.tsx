import { ObservacaoItem, StatusBadge, estaFinalizado, totalPedido, rotuloEspera } from '@/entities/pedido'
import type { PedidoResposta } from '@/entities/pedido'
import { AcoesPedido } from '@/features/gerenciar-pedido'
import { DataText } from '@/shared/ui/atoms'
import { formatCurrency } from '@/shared/lib/formatCurrency'

function ActiveCard({ pedido }: { pedido: PedidoResposta }) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-foreground">{pedido.nomeMesa}</p>
          <p className="text-sm text-muted-foreground">
            comanda <span className="text-foreground">{pedido.nomeCliente}</span>
          </p>
        </div>
        <DataText className="text-xs text-muted-foreground">{rotuloEspera(pedido.criadoEm)}</DataText>
      </div>

      <ul className="my-4 flex flex-col gap-1.5 text-sm">
        {pedido.itens.map((item) => (
          <li key={item.pratoId}>
            <span className="text-foreground">
              <DataText className="text-muted-foreground">{item.quantidade}×</DataText> {item.nomePrato}
            </span>
            {item.observacao && <ObservacaoItem notes={item.observacao} className="font-medium text-brand" />}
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
        <span className="text-foreground">{pedido.nomeMesa}</span>
        <span className="mx-2 text-muted-foreground">·</span>
        <span className="text-muted-foreground">{pedido.nomeCliente}</span>
      </div>
      <div className="flex items-center gap-3">
        <DataText className="text-xs text-muted-foreground">{formatCurrency(totalPedido(pedido))}</DataText>
        <StatusBadge status={pedido.status} />
      </div>
    </li>
  )
}

/** Orders in progress, oldest first, and the ones finished in the last 24 h (spec 020), newest first. */
export function FilaCozinha({ pedidos }: { pedidos: PedidoResposta[] }) {
  const active = pedidos
    .filter((o) => !estaFinalizado(o.status))
    .sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime())
  const finished = pedidos
    .filter((o) => estaFinalizado(o.status))
    .sort((a, b) => new Date(b.atualizadoEm).getTime() - new Date(a.atualizadoEm).getTime())

  return (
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
          <span className="text-xs font-normal text-muted-foreground">últimas 24 h</span>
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
  )
}
