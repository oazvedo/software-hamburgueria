import type { StatusPedido } from '@/entities/pedido/model/types'

export type StatusTone = 'active' | 'success' | 'muted' | 'destructive'

export interface StatusMeta {
  label: string
  hint: string
  tone: StatusTone
}

// Friendly, deploy-themed labels for each backend status.
export const STATUS_META: Record<StatusPedido, StatusMeta> = {
  Rascunho: { label: 'Rascunho', hint: 'pedido ainda em staging', tone: 'muted' },
  Criado: { label: 'Em produção', hint: 'buildando na cozinha…', tone: 'active' },
  Pronto: { label: 'Servido', hint: 'deploy concluído', tone: 'success' },
  Cancelado: { label: 'Cancelado', hint: 'rollback aplicado', tone: 'destructive' },
}

export type StageState = 'complete' | 'active' | 'pending' | 'failed'

export interface PipelineStage {
  key: string
  label: string
  hint: string
  state: StageState
}

const STAGES: Array<{ key: string; label: string; hint: string }> = [
  { key: 'received', label: 'Pedido recebido', hint: 'git commit -m "novo pedido"' },
  { key: 'production', label: 'Em produção', hint: 'building & deploy na cozinha' },
  { key: 'served', label: 'Servido', hint: 'deploy em produção concluído' },
]

// Rank of the stage a status currently sits at.
const STATUS_RANK: Record<StatusPedido, number> = {
  Rascunho: 0,
  Criado: 1,
  Pronto: 3, // beyond the last stage → everything complete
  Cancelado: 1,
}

/** Derives the deploy pipeline (3 stages) for a given order status. */
export function obterPipeline(status: StatusPedido): PipelineStage[] {
  const rank = STATUS_RANK[status]
  const cancelled = status === 'Cancelado'

  return STAGES.map((stage, i) => {
    let state: StageState
    if (cancelled) {
      state = i < rank ? 'complete' : i === rank ? 'failed' : 'pending'
    } else if (i < rank) {
      state = 'complete'
    } else if (i === rank) {
      state = 'active'
    } else {
      state = 'pending'
    }
    return { ...stage, state }
  })
}

export function estaFinalizado(status: StatusPedido): boolean {
  return status === 'Pronto' || status === 'Cancelado'
}
