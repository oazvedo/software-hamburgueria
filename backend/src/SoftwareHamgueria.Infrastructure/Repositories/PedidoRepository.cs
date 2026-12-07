using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data;

namespace SoftwareHamgueria.Infrastructure.Repositories;

public class PedidoRepository(AppDbContext context) : IPedidoRepository
{
    public async Task AdicionarAsync(Pedido pedido)
    {
        await context.Pedidos.AddAsync(pedido);
        await context.SaveChangesAsync();
    }

    public async Task AtualizarAsync(Pedido pedido)
    {
        context.Pedidos.Update(pedido);
        await context.SaveChangesAsync();
    }

    public Task<Pedido?> ObterPorIdAsync(Guid id) =>
        context.Pedidos
            .Include(o => o.Mesa)
            .Include(o => o.Itens).ThenInclude(i => i.Prato)
            .FirstOrDefaultAsync(o => o.Id == id);

    public async Task<IReadOnlyList<LinhaPedidoComanda>> ListarPedidosDeComandasEsquecidasDesdeAsync(DateTime idleSince) =>
        await context.Database.SqlQuery<LinhaPedidoComanda>($"""
            SELECT o."MesaId", t."Nome" AS "NomeMesa", o."NomeCliente", o."CriadoEm"
            FROM "Pedidos" o JOIN "Mesas" t ON t."Id" = o."MesaId"
            WHERE (o."MesaId", lower(o."NomeCliente")) IN (
                SELECT "MesaId", lower("NomeCliente") FROM "Pedidos"
                GROUP BY "MesaId", lower("NomeCliente")
                HAVING max("CriadoEm") < {idleSince})
            """).ToListAsync();

    public async Task<IEnumerable<Pedido>> ListarParaCozinhaAsync(DateTime finishedSince, int max) =>
        await context.Pedidos
            .Include(o => o.Mesa)
            .Include(o => o.Itens).ThenInclude(i => i.Prato)
            .Where(o => (o.Status != StatusPedido.Pronto && o.Status != StatusPedido.Cancelado) || o.AtualizadoEm >= finishedSince)
            .OrderByDescending(o => o.AtualizadoEm)
            .Take(max)
            .AsSplitQuery()
            .ToListAsync();

    public async Task<IEnumerable<Pedido>> ListarPorComandaAsync(Guid mesaId, string nomeCliente) =>
        await context.Pedidos
            .Include(o => o.Mesa)
            .Include(o => o.Itens).ThenInclude(i => i.Prato)
            .Where(o => o.MesaId == mesaId && o.NomeCliente.ToLower() == nomeCliente.ToLower())
            .OrderBy(o => o.CriadoEm)
            .ToListAsync();

    public async Task<IEnumerable<Pedido>> ListarPorMesaAsync(Guid mesaId) =>
        await context.Pedidos
            .Include(o => o.Mesa)
            .Include(o => o.Itens).ThenInclude(i => i.Prato)
            .Where(o => o.MesaId == mesaId)
            .OrderBy(o => o.CriadoEm)
            .ToListAsync();
}
