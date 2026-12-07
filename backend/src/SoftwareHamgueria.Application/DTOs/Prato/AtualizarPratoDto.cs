using System.Text.Json.Serialization;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Prato;

public record AtualizarPratoDto(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("description")] string Descricao,
    [property: JsonPropertyName("price")] decimal Preco,
    [property: JsonPropertyName("category")] Categoria Categoria);
