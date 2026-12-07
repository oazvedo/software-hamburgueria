using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Repositories;

public interface IComandaRepository
{
    Task<FechamentoComanda?> GetAsync(Guid mesaId, string nomeCliente);
    Task<IEnumerable<FechamentoComanda>> ListarPorMesaAsync(Guid mesaId);
    Task<IEnumerable<FechamentoComanda>> ListarAsync();
    Task RegistrarFechamentoAsync(Guid mesaId, string nomeCliente);
}
