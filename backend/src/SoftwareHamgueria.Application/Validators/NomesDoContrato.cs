using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.Json.Serialization;
using FluentValidation;

namespace SoftwareHamgueria.Application.Validators;

/// <summary>
/// Spec 027, fases 1 e 2: as propriedades dos DTOs já têm nome em português, mas a API ainda fala o JSON antigo
/// (<c>[JsonPropertyName]</c>). Os erros de validação apontam o campo pelo nome do JSON, com a primeira letra
/// maiúscula (<c>CustomerName</c>, <c>Items[0].Quantity</c>), como antes; o handler global passa para camelCase.
/// Sai na fase 3 (T09), junto com os <c>[JsonPropertyName]</c>.
/// </summary>
public static class NomesDoContrato
{
    [ModuleInitializer]
    internal static void Configurar() =>
        ValidatorOptions.Global.PropertyNameResolver = (_, member, _) => member is null ? null : De(member);

    /// <summary>Nome do campo no contrato: <c>NomesDoContrato.De&lt;ItemPedidoDto&gt;(nameof(ItemPedidoDto.Quantidade))</c>.</summary>
    public static string De<T>(string propriedade) =>
        typeof(T).GetProperty(propriedade) is { } p ? De(p) : propriedade;

    private static string De(MemberInfo member) =>
        member.GetCustomAttribute<JsonPropertyNameAttribute>()?.Name is { Length: > 0 } json
            ? char.ToUpperInvariant(json[0]) + json[1..]
            : member.Name;
}
