using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Repositories;

public interface IMesaRepository
{
    Task AdicionarAsync(Mesa mesa);
    Task AtualizarAsync(Mesa mesa);
    Task<Mesa?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<Mesa>> ListarAsync();
}
