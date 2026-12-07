using System.Text.Json.Serialization;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Pedido;

public record PedidoRespostaDto(
    Guid Id,
    [property: JsonPropertyName("tableId")] Guid MesaId,
    [property: JsonPropertyName("tableName")] string NomeMesa,
    [property: JsonPropertyName("customerName")] string NomeCliente,
    [property: JsonPropertyName("items")] List<ItemPedidoRespostaDto> Itens,
    StatusPedido Status,
    [property: JsonPropertyName("comandaClosed")] bool ComandaFechada,
    [property: JsonPropertyName("createdAt")] DateTime CriadoEm,
    [property: JsonPropertyName("updatedAt")] DateTime AtualizadoEm,
    // Only in the response that creates the order (ADR 0030): the client keeps it to change or cancel the order later.
    [property: JsonPropertyName("ownerToken")] string? TokenDono = null);

public record ItemPedidoRespostaDto(
    [property: JsonPropertyName("dishId")] Guid PratoId,
    [property: JsonPropertyName("dishName")] string NomePrato,
    [property: JsonPropertyName("price")] decimal Preco,
    [property: JsonPropertyName("quantity")] int Quantidade,
    [property: JsonPropertyName("notes")] string Observacao);

public record FecharComandaDto(
    [property: JsonPropertyName("tableId")] Guid MesaId,
    [property: JsonPropertyName("customerName")] string NomeCliente);
