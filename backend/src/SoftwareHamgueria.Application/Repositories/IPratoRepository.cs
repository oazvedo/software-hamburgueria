using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Repositories;

public interface IPratoRepository
{
    Task AdicionarAsync(Prato prato);
    Task AtualizarAsync(Prato prato);
    Task<Prato?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<Prato>> ListarAsync(bool onlyActive = false);
}
