using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

/// <summary>Query of a customer's comanda: <c>GET /api/order/comanda?tableId&amp;customer</c>.</summary>
public record ConsultaComanda(
    [property: JsonPropertyName("tableId")] Guid MesaId,
    [property: JsonPropertyName("customer")] string Cliente);
