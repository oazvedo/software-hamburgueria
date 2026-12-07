using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

public record PedidoRespostaDto(
    Guid Id,
    Guid MesaId,
    string NomeMesa,
    string NomeCliente,
    List<ItemPedidoRespostaDto> Itens,
    StatusPedido Status,
    bool ComandaFechada,
    DateTime CriadoEm,
    DateTime AtualizadoEm,
    // Only in the response that creates the order (ADR 0030): the client keeps it to change or cancel the order later.
    string? TokenDono = null);

public record ItemPedidoRespostaDto(Guid PratoId, string NomePrato, decimal Preco, int Quantidade, string Observacao);

public record FecharComandaDto(Guid MesaId, string NomeCliente);
