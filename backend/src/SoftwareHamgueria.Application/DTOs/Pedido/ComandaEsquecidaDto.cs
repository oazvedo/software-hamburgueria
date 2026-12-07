namespace SoftwareHamgueria.Application.DTOs.Pedido;

/// <summary>An open comanda with no new order for a while (spec 025): the kitchen decides whether to close it.</summary>
public record ComandaEsquecidaDto(
    Guid MesaId,
    string NomeMesa,
    string NomeCliente,
    DateTime UltimoPedidoEm,
    int Pedidos);
