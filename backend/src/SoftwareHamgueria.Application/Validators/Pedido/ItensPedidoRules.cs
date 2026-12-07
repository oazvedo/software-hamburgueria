using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;

namespace SoftwareHamgueria.Application.Validators.Pedido;

/// <summary>Item rules shared by creating and changing an order (spec 003, RN-01 and RN-05).</summary>
public static class ItensPedidoRules
{
    public static void Validate<T>(List<ItemPedidoDto>? itens, ValidationContext<T> context)
    {
        if (itens is null || itens.Count == 0)
        {
            context.AddFailure(nameof(CriarPedidoDto.Itens), "O pedido precisa de pelo menos um item.");
            return;
        }

        var totals = new Dictionary<Guid, int>();
        for (var i = 0; i < itens.Count; i++)
        {
            var item = itens[i];
            var n = i + 1;
            var path = $"{nameof(CriarPedidoDto.Itens)}[{i}]";

            if (item.PratoId == Guid.Empty)
                context.AddFailure($"{path}.{nameof(ItemPedidoDto.PratoId)}", $"Escolha o prato do item {n}.");

            if (item.Quantidade is < Limits.QuantidadeItemMin or > Limits.QuantidadeItemMax)
            {
                context.AddFailure($"{path}.{nameof(ItemPedidoDto.Quantidade)}",
                    $"A quantidade do item {n} vai de {Limits.QuantidadeItemMin} a {Limits.QuantidadeItemMax}.");
            }
            else if (item.PratoId != Guid.Empty)
            {
                // Repeated dishes are merged into one item (001/RN-04), so the limit applies to the sum.
                totals[item.PratoId] = totals.GetValueOrDefault(item.PratoId) + item.Quantidade;
                if (totals[item.PratoId] > Limits.QuantidadeItemMax)
                    context.AddFailure($"{path}.{nameof(ItemPedidoDto.Quantidade)}",
                        $"O prato do item {n} passa de {Limits.QuantidadeItemMax} unidades somando as repetições.");
            }

            if (item.Observacao is { Length: > Limits.ObservacaoItem })
                context.AddFailure($"{path}.{nameof(ItemPedidoDto.Observacao)}",
                    $"A observação do item {n} pode ter no máximo {Limits.ObservacaoItem} caracteres.");
        }
    }
}
