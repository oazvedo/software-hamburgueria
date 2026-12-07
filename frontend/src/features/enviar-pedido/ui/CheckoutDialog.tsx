import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Send } from 'lucide-react'
import { usePedidoStore, useComandasMesa } from '@/entities/pedido'
import { useMesas } from '@/entities/mesa'
import { useEnviarPedido } from '@/features/enviar-pedido/model/useEnviarPedido'
import { fieldErrors } from '@/shared/api/problem'
import { WindowDots } from '@/shared/ui/atoms'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/shared/ui/shadcn'
import { formatCurrency } from '@/shared/lib/formatCurrency'

const NEW = '__new__'

export function CheckoutDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const tableId = usePedidoStore((s) => s.tableId)
  const items = usePedidoStore((s) => s.items)
  const persistedName = usePedidoStore((s) => s.customerName)
  const setCustomerName = usePedidoStore((s) => s.setCustomerName)

  const { data: mesas } = useMesas()
  const { data: comandas, isLoading } = useComandasMesa(tableId ?? undefined, open)
  const submit = useEnviarPedido()
  const navigate = useNavigate()

  const [choice, setChoice] = useState<string>(NEW)
  const [newName, setNewName] = useState('')
  const inited = useRef(false)

  // Initialize once per open, after the existing comandas have loaded.
  useEffect(() => {
    if (!open) {
      inited.current = false
      return
    }
    if (inited.current || isLoading) return
    inited.current = true
    const existing = comandas ?? []
    if (persistedName && existing.includes(persistedName)) {
      setChoice(persistedName)
      setNewName('')
    } else {
      setChoice(NEW)
      setNewName(persistedName)
    }
  }, [open, isLoading, comandas, persistedName])

  const existing = comandas ?? []
  const creatingNew = choice === NEW || existing.length === 0
  const finalName = creatingNew ? newName.trim() : choice
  const tableName = mesas?.find((t) => t.id === tableId)?.tableName ?? tableId

  // Server refusals per field (spec 003, CA-11): the name under its input, everything else listed by dish.
  const errors = fieldErrors(submit.error)
  const nameError = creatingNew ? errors.customerName : undefined
  const otherErrors = Object.entries(errors)
    .filter(([field]) => field !== 'customerName' || !creatingNew)
    .map(([field, message]) => {
      const index = /^items\[(\d+)\]/.exec(field)?.[1]
      const prato = index === undefined ? undefined : items[Number(index)]?.name
      return prato ? `${prato}: ${message}` : message
    })

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const preview = {
    mesa: tableName,
    comanda: finalName || '???',
    itens: items.length,
    total: formatCurrency(total),
  }

  const handleConfirm = () => {
    if (!finalName || !tableId) return
    setCustomerName(finalName)
    submit.mutate(undefined, {
      onSuccess: (pedido) => {
        onOpenChange(false)
        navigate(`/comanda/${pedido.tableId}/${encodeURIComponent(pedido.customerName)}`)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0" showCloseButton={false}>
        {/* terminal title bar */}
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <WindowDots />
          <span className="ml-2 font-mono text-xs text-muted-foreground">checkout.json</span>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <DialogHeader>
            <DialogTitle>Identifique sua comanda</DialogTitle>
          </DialogHeader>

          {/* json preview */}
          <pre className="overflow-auto rounded-lg border border-border bg-background/60 p-3 font-mono text-xs text-muted-foreground">
            {JSON.stringify(preview, null, 2)}
          </pre>

          {/* comanda picker */}
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Spinner className="size-5" />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {existing.length > 0 && (
                <label className="flex flex-col gap-1">
                  <span className="font-mono text-xs text-muted-foreground">comanda</span>
                  <Select value={choice} onValueChange={setChoice}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="selecione a comanda…" />
                    </SelectTrigger>
                    <SelectContent>
                      {existing.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                      <SelectItem value={NEW}>
                        <Plus aria-hidden="true" />
                        Nova comanda
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </label>
              )}

              {creatingNew && (
                <label className="flex flex-col gap-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    {existing.length > 0 ? 'nome da nova comanda' : 'seu nome (comanda)'}
                  </span>
                  <Input
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value)
                      if (submit.isError) submit.reset()
                    }}
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby={nameError ? 'checkout-name-error' : undefined}
                    placeholder="ex.: joão"
                    maxLength={60}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && finalName) handleConfirm()
                    }}
                  />
                  {nameError && (
                    <span id="checkout-name-error" className="text-xs text-destructive">
                      {nameError}
                    </span>
                  )}
                </label>
              )}
            </div>
          )}

          {otherErrors.length > 0 && (
            <ul role="alert" className="flex flex-col gap-1 rounded-lg border border-destructive/40 p-3 text-xs text-destructive">
              {otherErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirm} disabled={!finalName || submit.isPending}>
              {creatingNew && existing.length > 0 && <Plus />}
              <Send />
              {submit.isPending ? 'Enviando…' : 'Enviar pedido'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
