using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

/// <summary>An open comanda with no new order for a while (spec 025): the kitchen decides whether to close it.</summary>
public record ComandaEsquecidaDto(
    [property: JsonPropertyName("tableId")] Guid MesaId,
    [property: JsonPropertyName("tableName")] string NomeMesa,
    [property: JsonPropertyName("customerName")] string NomeCliente,
    [property: JsonPropertyName("lastOrderAt")] DateTime UltimoPedidoEm,
    [property: JsonPropertyName("orders")] int Pedidos);
