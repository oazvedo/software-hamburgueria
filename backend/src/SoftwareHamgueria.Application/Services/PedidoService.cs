using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Messaging;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services.Interfaces;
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
        await AdicionarItensAsync(pedido, dto.Itens);

        await pedidoRepository.AdicionarAsync(pedido);
        var saved = await pedidoRepository.ObterPorIdAsync(pedido.Id);
        publisher.Publish("order.created", pedido.Id.ToString());
        // A brand-new order always reopens the comanda, so it is never closed.
        return ToDto(saved!, false);
    }

    public async Task<PedidoRespostaDto> AtualizarAsync(Guid id, AtualizarPedidoDto dto)
    {
        await updateValidator.ValidateAndThrowAsync(dto);

        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();

        pedido.Itens.Clear();
        await AdicionarItensAsync(pedido, dto.Itens);

        pedido.AtualizarStatus(StatusPedido.Rascunho);
        await pedidoRepository.AtualizarAsync(pedido);
        var saved = await pedidoRepository.ObterPorIdAsync(pedido.Id);
        publisher.Publish("order.updated", pedido.Id.ToString());
        return ToDto(saved!, false);
    }

    public async Task<PedidoRespostaDto?> ObterPorIdAsync(Guid id)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id);
        if (pedido is null) return null;
        var fechamento = await comandaRepository.GetAsync(pedido.MesaId, pedido.NomeCliente);
        return ToDto(pedido, EstaFechada(pedido, fechamento?.FechadoEm));
    }

    public async Task<IEnumerable<PedidoRespostaDto>> ListarAsync()
    {
        var pedidos = await pedidoRepository.ListarAsync();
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

    public async Task CancelarAsync(Guid id)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();
        pedido.Cancelar();
        await pedidoRepository.AtualizarAsync(pedido);
        publisher.Publish("order.cancelled", pedido.Id.ToString());
    }

    public async Task AtualizarStatusAsync(Guid id, StatusPedido status)
    {
        var pedido = await pedidoRepository.ObterPorIdAsync(id) ?? throw PedidoNaoEncontrado();
        pedido.AtualizarStatus(status);
        await pedidoRepository.AtualizarAsync(pedido);
    }

    public async Task FecharComandaAsync(FecharComandaDto dto)
    {
        await closeValidator.ValidateAndThrowAsync(dto);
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
}
