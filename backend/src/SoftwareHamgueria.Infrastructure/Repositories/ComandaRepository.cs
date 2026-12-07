using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data;

namespace SoftwareHamgueria.Infrastructure.Repositories;

public class ComandaRepository(AppDbContext context) : IComandaRepository
{
    public Task<FechamentoComanda?> GetAsync(Guid mesaId, string nomeCliente) =>
        context.FechamentosComanda.FirstOrDefaultAsync(
            c => c.MesaId == mesaId && c.NomeCliente.ToLower() == nomeCliente.ToLower());

    public async Task<IEnumerable<FechamentoComanda>> ListarPorMesaAsync(Guid mesaId) =>
        await context.FechamentosComanda.Where(c => c.MesaId == mesaId).ToListAsync();

    public async Task<IEnumerable<FechamentoComanda>> ListarAsync() =>
        await context.FechamentosComanda.ToListAsync();

    public async Task RegistrarFechamentoAsync(Guid mesaId, string nomeCliente)
    {
        var existing = await context.FechamentosComanda.FirstOrDefaultAsync(
            c => c.MesaId == mesaId && c.NomeCliente.ToLower() == nomeCliente.ToLower());
        if (existing is null)
            context.FechamentosComanda.Add(new FechamentoComanda(mesaId, nomeCliente));
        else
            existing.RenovarFechamento();
        await context.SaveChangesAsync();
    }
}
