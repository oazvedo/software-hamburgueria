using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data;

namespace SoftwareHamgueria.Infrastructure.Repositories;

public class MesaRepository(AppDbContext context) : IMesaRepository
{
    public async Task AdicionarAsync(Mesa mesa)
    {
        await context.Mesas.AddAsync(mesa);
        await context.SaveChangesAsync();
    }

    public async Task AtualizarAsync(Mesa mesa)
    {
        context.Mesas.Update(mesa);
        await context.SaveChangesAsync();
    }

    public Task<Mesa?> ObterPorIdAsync(Guid id) =>
        context.Mesas.FirstOrDefaultAsync(t => t.Id == id);

    public async Task<IEnumerable<Mesa>> ListarAsync() =>
        await context.Mesas.ToListAsync();
}
