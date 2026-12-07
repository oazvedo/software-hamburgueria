using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Messaging;
using SoftwareHamgueria.Application.Pedidos;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Application.Telemetry;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Services;

public class PedidoService(
    IPedidoRepository pedidoRepository,
    IPratoRepository pratoRepository,
    IMesaRepository mesaRepository,
    IComandaRepository comandaRepository,
    IPublicadorEventosPedido publisher,
    IValidator<CriarPedidoDto> createValidator,
    IValidator<AtualizarPedidoDto> updateValidator,
    IValidator<FecharComandaDto> closeValidator,
    IValidator<ConsultaComanda> comandaQueryValidator) : IPedidoService
{
    public async Task<PedidoRespostaDto> CriarAsync(CriarPedidoDto dto)
    {
        await createValidator.ValidateAndThrowAsync(dto);

        _ = await mesaRepository.ObterPorIdAsync(dto.MesaId)
            ?? throw new NotFoundException("A mesa informada não existe.");

        var pedido = new Pedido(dto.MesaId, dto.NomeCliente.Trim());
        var ownerToken = TokenDonoPedido.New();
        pedido.DefinirHashTokenDono(TokenDonoPedido.Hash(ownerToken));
        await AdicionarItensAsync(pedido, dto.Itens);

        // Outbox (ADR 0031): the event is staged first and saved by the same write as the order.
        publisher.Publish("order.created", pedido.Id.ToString());
        await pedidoRepository.AdicionarAsync(pedido);
        var saved = await pedidoRepository.ObterPorIdAsync(pedido.Id);
        HamgueriaTelemetry.OrdersCreated.Add(1);
        // A brand-new order always reopens the comanda, so it is never closed.
        return ToDto(saved!, false) with { TokenDono = ownerToken };
    }

    public async Task<PedidoRespostaDto> AtualizarAsync(Guid id, AtualizarPedidoDto dto, AtorPedido actor)
    {
        await updateValidator.ValidateAndThrowAsync(dto);

        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();
        EnsureMayChange(pedido, actor);
        if (!pedido.PodeIrPara(StatusPedido.Rascunho))
            throw new BusinessRuleException($"Um pedido {Final(pedido)} não pode mais ser alterado.");

        pedido.Itens.Clear();
        await AdicionarItensAsync(pedido, dto.Itens);

        pedido.AtualizarStatus(StatusPedido.Rascunho);
        publisher.Publish("order.updated", pedido.Id.ToString());
        await pedidoRepository.AtualizarAsync(pedido);
        var saved = await pedidoRepository.ObterPorIdAsync(pedido.Id);
        return ToDto(saved!, false);
    }

    public async Task<PedidoRespostaDto?> ObterPorIdAsync(Guid id)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id);
        if (pedido is null) return null;
        var fechamento = await comandaRepository.GetAsync(pedido.MesaId, pedido.NomeCliente);
        return ToDto(pedido, EstaFechada(pedido, fechamento?.FechadoEm));
    }

    /// <summary>
    /// Open comandas with no new order for <paramref name="horas"/> hours, 1 to 72 (spec 025): the kitchen is warned
    /// and decides. A comanda is open when it was never closed or got an order after the last closing.
    /// </summary>
    public async Task<IReadOnlyList<ComandaEsquecidaDto>> ListarComandasEsquecidasAsync(int horas)
    {
        if (horas is < 1 or > 72)
            throw new ValidationException([new FluentValidation.Results.ValidationFailure("horas", "As horas vão de 1 a 72.")]);
        var rows = await pedidoRepository.ListarPedidosDeComandasEsquecidasDesdeAsync(DateTime.UtcNow - TimeSpan.FromHours(horas));
        var fechamentos = MapaDeFechamentos(await comandaRepository.ListarAsync());
        var idle = new List<ComandaEsquecidaDto>();
        foreach (var comanda in rows.GroupBy(r => (r.MesaId, Nome: r.NomeCliente.ToLowerInvariant())))
        {
            // Only the orders after the last closing belong to the open comanda (a closed one reopens with a new order).
            var open = fechamentos.TryGetValue(comanda.Key, out var fechadoEm)
                ? comanda.Where(r => r.CriadoEm > fechadoEm).ToList()
                : comanda.ToList();
            if (open.Count == 0) continue;
            var last = open.MaxBy(r => r.CriadoEm)!;
            idle.Add(new ComandaEsquecidaDto(last.MesaId, last.NomeMesa, last.NomeCliente, last.CriadoEm, open.Count));
        }
        return idle.OrderBy(c => c.UltimoPedidoEm).ToList();
    }

    /// <summary>Kitchen board (spec 020): bounded, so it does not grow with the restaurant's whole history.</summary>
    public const int KitchenMaxOrders = 500;
    public static readonly TimeSpan KitchenFinishedWindow = TimeSpan.FromHours(24);

    public async Task<IEnumerable<PedidoRespostaDto>> ListarAsync()
    {
        var pedidos = await pedidoRepository.ListarParaCozinhaAsync(DateTime.UtcNow - KitchenFinishedWindow, KitchenMaxOrders);
        var fechamentos = MapaDeFechamentos(await comandaRepository.ListarAsync());
        return pedidos.Select(o => ToDto(o, EstaFechada(o, fechamentos)));
    }

    public async Task<IEnumerable<PedidoRespostaDto>> ObterComandaAsync(Guid mesaId, string nomeCliente)
    {
        await comandaQueryValidator.ValidateAndThrowAsync(new ConsultaComanda(mesaId, nomeCliente));
        var pedidos = await pedidoRepository.ListarPorComandaAsync(mesaId, nomeCliente);
        var fechamento = await comandaRepository.GetAsync(mesaId, nomeCliente);
        return pedidos.Select(o => ToDto(o, EstaFechada(o, fechamento?.FechadoEm)));
    }

    public async Task<IEnumerable<PedidoRespostaDto>> ListarPedidosDaMesaAsync(Guid mesaId)
    {
        var pedidos = await pedidoRepository.ListarPorMesaAsync(mesaId);
        var fechamentos = MapaDeFechamentos(await comandaRepository.ListarPorMesaAsync(mesaId));
        return pedidos.Select(o => ToDto(o, EstaFechada(o, fechamentos)));
    }

    public async Task CancelarAsync(Guid id, AtorPedido actor)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();
        EnsureMayChange(pedido, actor);
        if (!pedido.PodeIrPara(StatusPedido.Cancelado))
            throw new BusinessRuleException($"Um pedido {Final(pedido)} não pode ser cancelado.");
        pedido.Cancelar();
        publisher.Publish("order.cancelled", pedido.Id.ToString());
        await pedidoRepository.AtualizarAsync(pedido);
    }

    public async Task AtualizarStatusAsync(Guid id, StatusPedido status)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();
        if (!pedido.PodeIrPara(status))
            throw new BusinessRuleException(pedido.Finalizado
                ? $"Um pedido {Final(pedido)} não muda mais de status."
                : $"O pedido não pode ir de {StatusName(pedido.Status)} para {StatusName(status)}.");
        pedido.AtualizarStatus(status);
        await pedidoRepository.AtualizarAsync(pedido);
    }

    public async Task FecharComandaAsync(FecharComandaDto dto)
    {
        await closeValidator.ValidateAndThrowAsync(dto);
        _ = await mesaRepository.ObterPorIdAsync(dto.MesaId)
            ?? throw new NotFoundException("A mesa informada não existe.");
        await comandaRepository.RegistrarFechamentoAsync(dto.MesaId, dto.NomeCliente.Trim());
    }

    private async Task AdicionarItensAsync(Pedido pedido, IEnumerable<ItemPedidoDto> itens)
    {
        foreach (var item in itens)
        {
            var prato = await pratoRepository.ObterPorIdAsync(item.PratoId)
                ?? throw new NotFoundException("O prato informado não existe.");
            if (!prato.Ativo) throw new BusinessRuleException($"O prato {prato.Nome} não está disponível.");
            pedido.AdicionarItem(item.PratoId, item.Quantidade, item.Observacao ?? string.Empty);
        }
    }

    private static NotFoundException PedidoNaoEncontrado() => new("Pedido não encontrado.");

    private static Dictionary<(Guid, string), DateTime> MapaDeFechamentos(IEnumerable<FechamentoComanda> fechamentos)
    {
        var map = new Dictionary<(Guid, string), DateTime>();
        foreach (var c in fechamentos)
            map[(c.MesaId, c.NomeCliente.ToLowerInvariant())] = c.FechadoEm;
        return map;
    }

    private static bool EstaFechada(Pedido o, IReadOnlyDictionary<(Guid, string), DateTime> fechamentos) =>
        fechamentos.TryGetValue((o.MesaId, o.NomeCliente.ToLowerInvariant()), out var fechadoEm)
        && EstaFechada(o, fechadoEm);

    // A comanda is closed for this order if it was closed at/after the order was placed.
    private static bool EstaFechada(Pedido o, DateTime? fechadoEm) => fechadoEm is not null && o.CriadoEm <= fechadoEm.Value;

    private static PedidoRespostaDto ToDto(Pedido o, bool comandaFechada) =>
        new(o.Id, o.MesaId, o.Mesa?.Nome ?? string.Empty, o.NomeCliente,
            o.Itens.Select(i => new ItemPedidoRespostaDto(i.PratoId, i.Prato?.Nome ?? string.Empty, i.Prato?.Preco ?? 0, i.Quantidade, i.Observacao)).ToList(),
            o.Status, comandaFechada, o.CriadoEm, o.AtualizadoEm);

    /// <summary>The kitchen may always act; a customer needs the order's owner token (ADR 0030).</summary>
    private static void EnsureMayChange(Pedido pedido, AtorPedido actor)
    {
        if (actor.IsKitchen || TokenDonoPedido.Matches(pedido.HashTokenDono, actor.TokenDono)) return;
        throw new ForbiddenException("Só quem fez o pedido (ou a cozinha) pode alterar ou cancelar.");
    }

    private static string Final(Pedido pedido) => pedido.Status == StatusPedido.Pronto ? "já servido" : "cancelado";

    private static string StatusName(StatusPedido status) => status switch
    {
        StatusPedido.Rascunho => "rascunho",
        StatusPedido.Criado => "em produção",
        StatusPedido.Pronto => "servido",
        StatusPedido.Cancelado => "cancelado",
        _ => status.ToString(),
    };
}
