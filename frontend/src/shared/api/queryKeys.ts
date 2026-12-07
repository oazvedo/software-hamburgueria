export const queryKeys = {
  pratos: ['pratos'] as const,
  mesas: ['mesas'] as const,
  pedido: (id: string) => ['pedido', id] as const,
  comanda: (mesaId: string, cliente: string) => ['comanda', mesaId, cliente] as const,
  pedidosMesa: (mesaId: string) => ['pedidosMesa', mesaId] as const,
  comandasMesa: (mesaId: string) => ['comandasMesa', mesaId] as const,
  todosPedidos: ['todosPedidos'] as const,
  comandasEsquecidas: ['comandasEsquecidas'] as const,
  audit: (table: string) => ['audit', table] as const,
}
