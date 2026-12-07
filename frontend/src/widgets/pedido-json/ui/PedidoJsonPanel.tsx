import { useState } from 'react'
import { Highlight, themes } from 'prism-react-renderer'
import { Send, Trash2 } from 'lucide-react'
import { montarPedidoJson, QUANTIDADE_MAXIMA_ITEM, usePedidoStore } from '@/entities/pedido'
import { CheckoutDialog } from '@/features/enviar-pedido'
import { SelectMesa } from '@/features/selecionar-mesa'
import { WindowDots } from '@/shared/ui/atoms'
import { useThemeStore } from '@/shared/theme'
import { QuantityStepper } from '@/shared/ui/molecules'
import { Button, Input } from '@/shared/ui/shadcn'
import { formatCurrency } from '@/shared/lib/formatCurrency'

export function PedidoJsonPanel() {
  const theme = useThemeStore((s) => s.theme)
  const tableId = usePedidoStore((s) => s.mesaId)
  const customerName = usePedidoStore((s) => s.nomeCliente)
  const items = usePedidoStore((s) => s.itens)
  const setQuantity = usePedidoStore((s) => s.setQuantity)
  const setNotes = usePedidoStore((s) => s.setNotes)
  const clear = usePedidoStore((s) => s.clear)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const json = montarPedidoJson({ mesaId: tableId, nomeCliente: customerName, itens: items })
  const code = JSON.stringify(json, null, 2)
  const canSubmit = Boolean(tableId) && items.length > 0

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-card shadow-sm">
      {/* terminal title bar */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <WindowDots />
        <span className="ml-2 font-mono text-xs text-muted-foreground">order.json</span>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <SelectMesa />
        <Button size="sm" variant="ghost" onClick={clear} disabled={items.length === 0}>
          <Trash2 />
          Limpar
        </Button>
      </div>

      {/* live json */}
      <div className="flex-1 overflow-auto p-3 font-mono text-sm">
        <Highlight theme={theme === 'dark' ? themes.vsDark : themes.vsLight} code={code} language="json">
          {({ style, tokens, getLineProps, getTokenProps }) => (
            <pre style={{ ...style, background: 'transparent', margin: 0 }}>
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  <span className="mr-3 select-none text-muted-foreground/40">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>

      {/* editable quantities + per-item notes */}
      {items.length > 0 && (
        <div className="max-h-64 overflow-auto border-t border-border p-3">
          {items.map((item) => (
            <div key={item.pratoId} className="flex flex-col gap-1.5 border-b border-border/60 py-2 last:border-b-0">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate text-foreground">{item.nome}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatCurrency(item.preco * item.quantidade)}
                  </span>
                  <QuantityStepper
                    value={item.quantidade}
                    max={QUANTIDADE_MAXIMA_ITEM}
                    onChange={(q) => setQuantity(item.pratoId, q)}
                  />
                </div>
              </div>
              <Input
                value={item.observacao}
                onChange={(e) => setNotes(item.pratoId, e.target.value)}
                placeholder="observações (ex.: sem cebola)"
                maxLength={200}
                className="h-7 text-xs"
              />
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">total</span>
          <span className="font-mono font-semibold text-foreground">{formatCurrency(json.total)}</span>
        </div>
        <Button className="w-full" disabled={!canSubmit} onClick={() => setCheckoutOpen(true)}>
          <Send />
          Enviar pedido
        </Button>
        {items.length > 0 && !tableId && (
          <p className="mt-2 text-xs text-muted-foreground">Selecione uma mesa para enviar o pedido.</p>
        )}
      </div>

      <CheckoutDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </div>
  )
}
