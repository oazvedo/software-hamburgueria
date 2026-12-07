using System.Text.Json.Serialization;

namespace SoftwareHamgueria.Domain.Entities;

// O nome em inglês no JSON é o contrato atual da API; sai na fase 3 da spec 027 (ADR 0032).
// A ordem dos valores é a gravada na base: não reordene.
public enum StatusPedido
{
    [JsonStringEnumMemberName("Created")] Criado,
    [JsonStringEnumMemberName("Draft")] Rascunho,
    [JsonStringEnumMemberName("Cancelled")] Cancelado,
    [JsonStringEnumMemberName("Done")] Pronto
}
