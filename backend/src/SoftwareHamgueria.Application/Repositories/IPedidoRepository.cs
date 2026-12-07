using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Repositories;

public interface IPedidoRepository
{
    Task AdicionarAsync(Pedido pedido);
    Task AtualizarAsync(Pedido pedido);
    Task<Pedido?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<Pedido>> ListarAsync();
    Task<IEnumerable<Pedido>> ListarPorComandaAsync(Guid mesaId, string nomeCliente);
    Task<IEnumerable<Pedido>> ListarPorMesaAsync(Guid mesaId);
}
