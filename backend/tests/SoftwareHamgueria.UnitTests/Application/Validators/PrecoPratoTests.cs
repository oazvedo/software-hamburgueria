using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.Validators.Prato;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Application.Validators;

public class PrecoPratoTests
{
    private static IEnumerable<string> Errors(decimal preco) =>
        new CriarPratoDtoValidator().Validate(new CriarPratoDto("Burger", "ok", preco, Categoria.Hamburgueres))
            .Errors.Select(e => e.ErrorMessage);

    [Theory(DisplayName = "016/CA-01: preço com até 2 casas é aceito, exatamente como foi digitado")]
    [InlineData("0.01")]
    [InlineData("19.99")]
    [InlineData("34.90")]
    [InlineData("99999999.99")]
    public void TwoPlaces_AreAccepted(string preco) => Assert.Empty(Errors(decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture)));

    [Theory(DisplayName = "016/CA-02 (falha): preço com mais de 2 casas é recusado em vez de arredondado")]
    [InlineData("19.999")]
    [InlineData("0.001")]
    public void MoreThanTwoPlaces_AreRejected(string preco) =>
        Assert.Contains("O preço do prato vai até 99.999.999,99, com no máximo 2 casas decimais.",
            Errors(decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture)));
}
