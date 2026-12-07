using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Mesa;

public record CriarMesaDto([property: JsonPropertyName("tableName")] string Nome);
