namespace SoftwareHamgueria.Application.DTOs.Pedido;

/// <summary>Query of a customer's comanda: <c>GET /api/pedido/comanda?mesaId&amp;cliente</c>.</summary>
public record ConsultaComanda(Guid MesaId, string Cliente);
