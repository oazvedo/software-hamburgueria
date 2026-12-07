export const queryKeys = {
  pratos: ['dishes'] as const,
  mesas: ['tables'] as const,
  pedido: (id: string) => ['order', id] as const,
  comanda: (tableId: string, customer: string) => ['comanda', tableId, customer] as const,
  pedidosMesa: (tableId: string) => ['tableOrders', tableId] as const,
  comandasMesa: (tableId: string) => ['tableComandas', tableId] as const,
  todosPedidos: ['allOrders'] as const,
  comandasEsquecidas: ['idleComandas'] as const,
  audit: (mesa: string) => ['audit', mesa] as const,
}
