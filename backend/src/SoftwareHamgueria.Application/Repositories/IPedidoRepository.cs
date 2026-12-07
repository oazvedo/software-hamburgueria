using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Repositories;

public interface IPedidoRepository
{
    Task AdicionarAsync(Pedido pedido);
    Task AtualizarAsync(Pedido pedido);
    Task<Pedido?> ObterPorIdAsync(Guid id);
    /// <summary>Pedidos still in progress (any age) plus those finished since <paramref name="finishedSince"/>, newest first, at most <paramref name="max"/>.</summary>
    Task<IEnumerable<Pedido>> ListarParaCozinhaAsync(DateTime finishedSince, int max);

    /// <summary>
    /// Every order (table, table name, customer name as typed, time) of the comandas whose last order is older than
    /// <paramref name="idleSince"/>. A comanda is table + name ignoring case (ADR 0014), like everywhere else.
    /// </summary>
    Task<IReadOnlyList<LinhaPedidoComanda>> ListarPedidosDeComandasEsquecidasDesdeAsync(DateTime idleSince);
    Task<IEnumerable<Pedido>> ListarPorComandaAsync(Guid mesaId, string nomeCliente);
    Task<IEnumerable<Pedido>> ListarPorMesaAsync(Guid mesaId);
}

/// <summary>One order of a comanda, as the idle-comandas warning needs it (spec 025).</summary>
public record LinhaPedidoComanda(Guid MesaId, string NomeMesa, string NomeCliente, DateTime CriadoEm);
