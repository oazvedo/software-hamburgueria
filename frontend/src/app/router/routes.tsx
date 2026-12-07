import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { HomePage } from '@/pages/home'
import { CardapioPage } from '@/pages/cardapio'
import { StatusPedidoPage } from '@/pages/status-pedido'
import { ComandaPage } from '@/pages/comanda'
import { PedidosMesaPage } from '@/pages/pedidos-mesa'
import { ProducaoPage } from '@/pages/producao'

// Links antigos de acompanhamento continuam levando ao mesmo pedido (spec 007, RN-05).
function RedirecionarPedidoAntigo() {
  const { id } = useParams<{ id: string }>()
  return <Navigate to={`/pedido/${id}`} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/cardapio" element={<CardapioPage />} />
      <Route path="/pedido/:id" element={<StatusPedidoPage />} />
      <Route path="/comanda/:tableId/:customerName" element={<ComandaPage />} />
      <Route path="/mesa/:tableId" element={<PedidosMesaPage />} />
      <Route path="/producao" element={<ProducaoPage />} />
      <Route path="/menu" element={<Navigate to="/cardapio" replace />} />
      <Route path="/order/:id" element={<RedirecionarPedidoAntigo />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
