using System.Text.Json.Serialization;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Prato;

public record PratoRespostaDto(
    Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("description")] string Descricao,
    [property: JsonPropertyName("price")] decimal Preco,
    [property: JsonPropertyName("category")] Categoria Categoria,
    [property: JsonPropertyName("isActive")] bool Ativo,
    [property: JsonPropertyName("createdAt")] DateTime CriadoEm,
    [property: JsonPropertyName("updatedAt")] DateTime AtualizadoEm);
