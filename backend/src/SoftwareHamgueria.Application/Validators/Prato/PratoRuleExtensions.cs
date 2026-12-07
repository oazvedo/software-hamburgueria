using FluentValidation;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Validators.Prato;

/// <summary>Prato fields shared by create and update (spec 003, RN-03).</summary>
public static class PratoRuleExtensions
{
    public static IRuleBuilderOptions<T, string> NomePrato<T>(this IRuleBuilder<T, string> rule) =>
        rule.RequiredTrimmed(Limits.NomePrato,
            "Informe o nome do prato.",
            $"O nome do prato pode ter no máximo {Limits.NomePrato} caracteres.");

    public static IRuleBuilderOptions<T, string> DescricaoPrato<T>(this IRuleBuilder<T, string> rule) =>
        rule.Must(d => d is null || d.Length <= Limits.DescricaoPrato)
            .WithMessage($"A descrição do prato pode ter no máximo {Limits.DescricaoPrato} caracteres.");

    public static IRuleBuilderOptions<T, decimal> PrecoPrato<T>(this IRuleBuilder<T, decimal> rule) =>
        rule.GreaterThan(0).WithMessage("O preço do prato precisa ser maior que zero.")
            // numeric(10,2) in the database (spec 016): reject what would be silently rounded.
            .PrecisionScale(10, 2, ignoreTrailingZeros: true)
            .WithMessage("O preço do prato vai até 99.999.999,99, com no máximo 2 casas decimais.");

    public static IRuleBuilderOptions<T, Categoria> CategoriaPrato<T>(this IRuleBuilder<T, Categoria> rule) =>
        rule.IsInEnum().WithMessage("Escolha uma categoria do cardápio.");
}
