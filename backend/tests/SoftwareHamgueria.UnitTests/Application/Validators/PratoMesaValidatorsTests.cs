using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Application.Validators.Prato;
using SoftwareHamgueria.Application.Validators.Mesa;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Application.Validators;

public class PratoMesaValidatorsTests
{
    private static Dictionary<string, string> Errors(CriarPratoDto dto) =>
        new CriarPratoDtoValidator().Validate(dto).Errors.ToDictionary(e => e.PropertyName, e => e.ErrorMessage);

    private static CriarPratoDto Prato(string nome = "Burger", string descricao = "ok", decimal preco = 10,
        Categoria categoria = Categoria.Hamburgueres) => new(nome, descricao, preco, categoria);

    [Fact(DisplayName = "003/CA-07: prato com dados válidos passa")]
    public void Dish_Valid_Passes()
    {
        Assert.True(new CriarPratoDtoValidator().Validate(Prato(new string('a', 200), new string('d', 1000))).IsValid);
    }

    [Theory(DisplayName = "003/CA-07: prato com campo inválido é recusado indicando o campo")]
    [InlineData("name-empty", "Name", "Informe o nome do prato.")]
    [InlineData("name-201", "Name", "O nome do prato pode ter no máximo 200 caracteres.")]
    [InlineData("description-1001", "Description", "A descrição do prato pode ter no máximo 1000 caracteres.")]
    [InlineData("price-0", "Price", "O preço do prato precisa ser maior que zero.")]
    [InlineData("price-negative", "Price", "O preço do prato precisa ser maior que zero.")]
    [InlineData("category", "Category", "Escolha uma categoria do cardápio.")]
    public void Dish_InvalidField_IsRejected(string scenario, string field, string message)
    {
        var dto = scenario switch
        {
            "name-empty" => Prato(nome: "  "),
            "name-201" => Prato(nome: new string('a', 201)),
            "description-1001" => Prato(descricao: new string('d', 1001)),
            "price-0" => Prato(preco: 0),
            "price-negative" => Prato(preco: -5),
            _ => Prato(categoria: (Categoria)99),
        };

        Assert.Equal(message, Errors(dto)[field]);
    }

    [Fact(DisplayName = "003/CA-07: alterar prato segue as mesmas regras")]
    public void UpdateDish_Invalid_IsRejected()
    {
        var result = new AtualizarPratoDtoValidator().Validate(new AtualizarPratoDto("", "ok", 0, Categoria.Bebidas));

        Assert.Equal(["Name", "Price"], result.Errors.Select(e => e.PropertyName).Order());
    }

    [Theory(DisplayName = "003/CA-08: mesa com nome vazio ou acima de 100 caracteres é recusada")]
    [InlineData(0, "Informe o nome da mesa.")]
    [InlineData(101, "O nome da mesa pode ter no máximo 100 caracteres.")]
    public void Table_InvalidName_IsRejected(int length, string message)
    {
        var nome = new string('m', length);

        Assert.Equal(message, Assert.Single(new CriarMesaDtoValidator().Validate(new CriarMesaDto(nome)).Errors).ErrorMessage);
        Assert.Equal(message, Assert.Single(new AtualizarMesaDtoValidator().Validate(new AtualizarMesaDto(nome)).Errors).ErrorMessage);
    }

    [Fact(DisplayName = "003/CA-08: mesa com 100 caracteres é aceita")]
    public void Table_At100_IsValid()
    {
        Assert.True(new CriarMesaDtoValidator().Validate(new CriarMesaDto(new string('m', 100))).IsValid);
    }
}
