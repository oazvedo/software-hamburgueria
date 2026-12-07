using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data;

namespace SoftwareHamgueria.Infrastructure.Repositories;

public class PratoRepository(AppDbContext context) : IPratoRepository
{
    public async Task AdicionarAsync(Prato prato)
    {
        await context.Pratos.AddAsync(prato);
        await context.SaveChangesAsync();
    }

    public async Task AtualizarAsync(Prato prato)
    {
        context.Pratos.Update(prato);
        await context.SaveChangesAsync();
    }

    public Task<Prato?> ObterPorIdAsync(Guid id) =>
        context.Pratos.FirstOrDefaultAsync(d => d.Id == id);

    public async Task<IEnumerable<Prato>> ListarAsync(bool onlyActive = false) =>
        await context.Pratos.Where(d => !onlyActive || d.Ativo).ToListAsync();
}
