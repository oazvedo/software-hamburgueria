using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Domain.Entities;

// O nome em inglês no JSON é o contrato atual da API; sai na fase 3 da spec 007 (ADR 0026).
// A ordem dos valores é a gravada na base: não reordene.
public enum Categoria
{
    [JsonStringEnumMemberName("Starters")] Entradas,
    [JsonStringEnumMemberName("Hamburgers")] Hamburgueres,
    [JsonStringEnumMemberName("Salads")] Saladas,
    [JsonStringEnumMemberName("Drinks")] Bebidas,
    [JsonStringEnumMemberName("Dessert")] Sobremesas
}
