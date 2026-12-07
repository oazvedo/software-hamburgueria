using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

public record AtualizarPedidoDto([property: JsonPropertyName("items")] List<ItemPedidoDto> Itens);
