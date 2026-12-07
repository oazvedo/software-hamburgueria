export type AuditTable = 'Pedidos' | 'ItensPedido' | 'Pratos' | 'Mesas' | 'FechamentosComanda'
/** Names the tables had before spec 027: history written earlier keeps them (027/CA-11). */
export type PreviousAuditTable = 'Orders' | 'OrderItems' | 'Dishes' | 'Tables' | 'ComandaClosures'
export type AuditOperation = 'INSERT' | 'UPDATE' | 'DELETE'

export interface AuditEntry {
  id: number
  table: AuditTable | PreviousAuditTable
  operation: AuditOperation
  rowId: string | null
  changedFields: string[]
  oldValues: string | null
  newValues: string | null
  author: string
  frontendUrl: string | null
  requestId: string | null
  createdAt: string
}

export interface AuditPage {
  items: AuditEntry[]
  page: number
  pageSize: number
  hasMore: boolean
}

export const AUDIT_TABLE_LABEL: Record<AuditTable, string> = {
  Pedidos: 'pedido',
  ItensPedido: 'item de pedido',
  Pratos: 'prato',
  Mesas: 'mesa',
  FechamentosComanda: 'fechamento de comanda',
}

const CURRENT_TABLE: Record<PreviousAuditTable, AuditTable> = {
  Orders: 'Pedidos',
  OrderItems: 'ItensPedido',
  Dishes: 'Pratos',
  Tables: 'Mesas',
  ComandaClosures: 'FechamentosComanda',
}

/** Label of the table of an entry, whether it was written before or after the rename. */
export function auditTableLabel(table: AuditTable | PreviousAuditTable): string {
  return AUDIT_TABLE_LABEL[table in CURRENT_TABLE ? CURRENT_TABLE[table as PreviousAuditTable] : (table as AuditTable)]
}

export const AUDIT_OPERATION_LABEL: Record<AuditOperation, string> = {
  INSERT: 'criou',
  UPDATE: 'alterou',
  DELETE: 'removeu',
}
