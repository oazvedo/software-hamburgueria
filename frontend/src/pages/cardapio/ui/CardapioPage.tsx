import { Link } from 'react-router-dom'
import { Receipt } from 'lucide-react'
import { Header } from '@/widgets/header'
import { CatalogoCardapio } from '@/widgets/catalogo-cardapio'
import { PedidoJsonPanel } from '@/widgets/pedido-json'
import { usePedidoStore } from '@/entities/pedido'
import { useMesas } from '@/entities/mesa'

function ComandaChip() {
  const tableId = usePedidoStore((s) => s.tableId)
  const customerName = usePedidoStore((s) => s.customerName)
  const { data: mesas } = useMesas()
  if (!tableId || !customerName.trim()) return null

  const tableName = mesas?.find((t) => t.id === tableId)?.tableName

  return (
    <Link
      to={`/comanda/${tableId}/${encodeURIComponent(customerName)}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-muted-foreground/40 hover:text-foreground"
    >
      <Receipt className="size-3.5" />
      <span className="font-medium text-foreground">{customerName}</span>
      {tableName && (
        <>
          <span className="text-muted-foreground/60">·</span>
          <span>{tableName}</span>
        </>
      )}
    </Link>
  )
}

export function CardapioPage() {
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_500px]">
        <section className="min-w-0">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Cardápio</h1>
              {/* EXCEÇÃO ao ruido-scan/code-crumb: rótulo de seção em forma de comentário, identidade dev do produto (spec 006, RN-02) */}
              <p className="mt-1 font-mono text-sm text-muted-foreground">// monte seu pedido</p>
            </div>
            <ComandaChip />
          </div>
          <CatalogoCardapio />
        </section>
        <aside className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
          <PedidoJsonPanel />
        </aside>
      </main>
    </div>
  )
}
