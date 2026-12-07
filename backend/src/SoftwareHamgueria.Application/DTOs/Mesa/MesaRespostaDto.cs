using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Mesa;

public record MesaRespostaDto(
    Guid Id,
    [property: JsonPropertyName("tableName")] string Nome,
    [property: JsonPropertyName("isActive")] bool Ativo,
    [property: JsonPropertyName("createdAt")] DateTime CriadoEm,
    [property: JsonPropertyName("updatedAt")] DateTime AtualizadoEm);
