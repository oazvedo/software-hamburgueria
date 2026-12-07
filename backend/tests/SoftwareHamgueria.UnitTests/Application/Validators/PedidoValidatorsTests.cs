using FluentValidation.Results;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Validators.Pedido;

namespace SoftwareHamgueria.UnitTests.Application.Validators;

public class PedidoValidatorsTests
{
    private static readonly Guid Mesa = Guid.NewGuid();
    private static readonly Guid Prato = Guid.NewGuid();

    private static CriarPedidoDto Pedido(string cliente = "Ana", params ItemPedidoDto[] itens) =>
        new(Mesa, cliente, itens.Length == 0 ? [new ItemPedidoDto(Prato, 1)] : [.. itens]);

    private static ValidationResult Validate(CriarPedidoDto dto) => new CriarPedidoDtoValidator().Validate(dto);

    private static Dictionary<string, string> Errors(ValidationResult r) =>
        r.Errors.ToDictionary(e => e.PropertyName, e => e.ErrorMessage);

    [Fact(DisplayName = "003/CA-01: pedido com 20 unidades e observação de 200 caracteres é válido")]
    public void Create_AtTheLimits_IsValid()
    {
        var result = Validate(Pedido("Ana", new ItemPedidoDto(Prato, 20, new string('x', 200))));

        Assert.True(result.IsValid);
    }

    [Fact(DisplayName = "003/CA-02: pedido sem nenhum item é recusado")]
    public void Create_WithoutItems_IsRejected()
    {
        var result = Validate(new CriarPedidoDto(Mesa, "Ana", []));

        Assert.Equal("O pedido precisa de pelo menos um item.", Errors(result)["Itens"]);
    }

    [Fact(DisplayName = "003/CA-02: pedido sem a lista de itens é recusado")]
    public void Create_NullItems_IsRejected()
    {
        var result = Validate(new CriarPedidoDto(Mesa, "Ana", null!));

        Assert.Contains("Itens", Errors(result).Keys);
    }

    [Theory(DisplayName = "003/CA-03: quantidade fora de 1 a 20 é recusada indicando o item")]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(21)]
    public void Create_QuantityOutOfRange_IsRejected(int quantidade)
    {
        var result = Validate(Pedido("Ana", new ItemPedidoDto(Guid.NewGuid(), 1), new ItemPedidoDto(Prato, quantidade)));

        Assert.Equal("A quantidade do item 2 vai de 1 a 20.", Errors(result)["Itens[1].Quantidade"]);
    }

    [Fact(DisplayName = "003/CA-03: o mesmo prato repetido não passa de 20 somando as repetições")]
    public void Create_RepeatedDishOver20_IsRejected()
    {
        var result = Validate(Pedido("Ana", new ItemPedidoDto(Prato, 15), new ItemPedidoDto(Prato, 6)));

        Assert.Equal(["Itens[1].Quantidade"], Errors(result).Keys);
    }

    [Fact(DisplayName = "003/CA-03: alterar o pedido segue as mesmas regras de item")]
    public void Update_QuantityOutOfRange_IsRejected()
    {
        var result = new AtualizarPedidoDtoValidator().Validate(new AtualizarPedidoDto([new ItemPedidoDto(Prato, 0)]));

        Assert.Equal("A quantidade do item 1 vai de 1 a 20.", Errors(result)["Itens[0].Quantidade"]);
    }

    [Fact(DisplayName = "003/CA-03: alterar o pedido sem itens é recusado")]
    public void Update_WithoutItems_IsRejected()
    {
        var result = new AtualizarPedidoDtoValidator().Validate(new AtualizarPedidoDto([]));

        Assert.Contains("Itens", Errors(result).Keys);
    }

    [Fact(DisplayName = "003/CA-04: observação com 201 caracteres é recusada com o limite")]
    public void Create_NotesTooLong_IsRejected()
    {
        var result = Validate(Pedido("Ana", new ItemPedidoDto(Prato, 1, new string('x', 201))));

        Assert.Equal("A observação do item 1 pode ter no máximo 200 caracteres.", Errors(result)["Itens[0].Observacao"]);
    }

    [Theory(DisplayName = "003/CA-05: nome de comanda vazio, só com espaços ou longo demais é recusado")]
    [InlineData("", "Informe o nome da comanda.")]
    [InlineData("   ", "Informe o nome da comanda.")]
    [InlineData(null, "Informe o nome da comanda.")]
    [InlineData("61", "O nome da comanda pode ter no máximo 60 caracteres.")]
    public void Create_InvalidCustomerName_IsRejected(string? cliente, string message)
    {
        var nome = cliente == "61" ? new string('a', 61) : cliente;

        var result = Validate(Pedido(nome!));

        Assert.Equal(message, Errors(result)["NomeCliente"]);
    }

    [Fact(DisplayName = "003/CA-05: nome de comanda com 60 caracteres, mesmo com espaços nas pontas, é aceito")]
    public void Create_CustomerNameAt60_IsValid()
    {
        Assert.True(Validate(Pedido($"  {new string('a', 60)}  ")).IsValid);
    }

    [Theory(DisplayName = "003/CA-05: fechar comanda e consultar comanda checam o nome")]
    [InlineData("")]
    [InlineData("61")]
    public void CloseAndQuery_InvalidCustomerName_IsRejected(string cliente)
    {
        var nome = cliente == "61" ? new string('a', 61) : cliente;

        Assert.Contains("NomeCliente", Errors(new FecharComandaDtoValidator().Validate(new FecharComandaDto(Mesa, nome))).Keys);
        Assert.Contains("Cliente", Errors(new ConsultaComandaValidator().Validate(new ConsultaComanda(Mesa, nome))).Keys);
    }

    [Fact(DisplayName = "003/CA-05: fechar comanda com nome válido é aceito")]
    public void Close_ValidName_IsValid()
    {
        Assert.True(new FecharComandaDtoValidator().Validate(new FecharComandaDto(Mesa, "Ana")).IsValid);
    }

    [Fact(DisplayName = "003/CA-06: vários problemas vêm de uma vez")]
    public void Create_SeveralProblems_AreAllReported()
    {
        var result = Validate(Pedido("", new ItemPedidoDto(Prato, 0)));

        Assert.Equal(["Itens[0].Quantidade", "NomeCliente"], Errors(result).Keys.Order());
    }

    [Fact(DisplayName = "003/RN-01: pedido sem mesa é recusado")]
    public void Create_WithoutTable_IsRejected()
    {
        var result = Validate(new CriarPedidoDto(Guid.Empty, "Ana", [new ItemPedidoDto(Prato, 1)]));

        Assert.Equal("Escolha uma mesa.", Errors(result)["MesaId"]);
    }
}
