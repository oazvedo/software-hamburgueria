using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

public record CriarPedidoDto(
    [property: JsonPropertyName("tableId")] Guid MesaId,
    [property: JsonPropertyName("customerName")] string NomeCliente,
    [property: JsonPropertyName("items")] List<ItemPedidoDto> Itens);
public record ItemPedidoDto(
    [property: JsonPropertyName("dishId")] Guid PratoId,
    [property: JsonPropertyName("quantity")] int Quantidade,
    [property: JsonPropertyName("notes")] string? Observacao = null);
