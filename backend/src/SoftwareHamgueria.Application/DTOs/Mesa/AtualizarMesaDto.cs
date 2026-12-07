using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Application.DTOs.Mesa;

public record AtualizarMesaDto([property: JsonPropertyName("tableName")] string Nome);
