namespace SoftwareHamgueria.Application.DTOs.Pedido;

public record CriarPedidoDto(Guid MesaId, string NomeCliente, List<ItemPedidoDto> Itens);
public record ItemPedidoDto(Guid PratoId, int Quantidade, string? Observacao = null);
