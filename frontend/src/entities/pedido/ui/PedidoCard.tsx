import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { PipelinePedido } from '@/entities/pedido/ui/PipelinePedido'
import { StatusBadge } from '@/entities/pedido/ui/StatusBadge'
import { ObservacaoItem } from '@/entities/pedido/ui/ObservacaoItem'
import { totalPedido } from '@/entities/pedido/model/totalPedido'
import type { PedidoResposta } from '@/entities/pedido/api/pedidoApi'
import { formatCurrency } from '@/shared/lib/formatCurrency'

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** A single order summary card: id/time, status, compact pipeline, items, total. */
export function PedidoCard({ pedido }: { pedido: PedidoResposta }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="font-mono text-xs text-muted-foreground">
          order/<span className="text-foreground">{pedido.id.slice(0, 8)}</span>
          <span className="mx-2">·</span>
          {formatTime(pedido.criadoEm)}
        </div>
        <StatusBadge status={pedido.status} />
      </div>

      <div className="my-4">
        <PipelinePedido status={pedido.status} variant="compact" />
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {pedido.itens.map((item) => (
          <li key={item.pratoId} className="flex items-start justify-between gap-3">
            <span className="text-foreground">
              <span className="font-mono text-muted-foreground">{item.quantidade}×</span> {item.nomePrato}
              {item.observacao && <ObservacaoItem notes={item.observacao} className="text-muted-foreground" />}
            </span>
            <span className="font-mono text-muted-foreground">
              {formatCurrency(item.preco * item.quantidade)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <Link
          to={`/pedido/${pedido.id}`}
          className="inline-flex items-center gap-0.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Ver detalhe
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
        <span className="font-mono font-semibold text-foreground">{formatCurrency(totalPedido(pedido))}</span>
      </div>
    </div>
  )
}
