using System.Net;
using System.Net.Http.Json;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class PedidoEndpointsTests(HamgueriaApiFactory factory)
{
    private readonly ApiClient _api = factory.CreateApiClient();

    [Fact(DisplayName = "001/CA-03: pedido com mesa, itens e nome é criado como recebido e gera o evento order.created")]
    public async Task Post_ValidOrder_Returns201AsCreated()
    {
        var cliente = ApiClient.ClienteUnico();

        var response = await _api.EnviarPedidoAsync(await _api.MontarPedidoAsync(cliente, quantidade: 2, observacao: "sem cebola"));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var pedido = (await _api.ReadAsync<PedidoRespostaDto>(response))!;
        Assert.Equal($"/api/pedido/{pedido.Id}", response.Headers.Location?.AbsolutePath, ignoreCase: true);
        Assert.Equal(StatusPedido.Criado, pedido.Status);
        Assert.Equal(cliente, pedido.NomeCliente);
        var item = Assert.Single(pedido.Itens);
        Assert.Equal((2, "sem cebola"), (item.Quantidade, item.Observacao));
        Assert.True(factory.Publisher.WasPublished("order.created", pedido.Id.ToString()));
    }

    [Theory(DisplayName = "001/CA-04: pedido sem nome de comanda é recusado")]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Post_WithoutCustomerName_Returns400(string cliente)
    {
        var response = await _api.EnviarPedidoAsync(await _api.MontarPedidoAsync(cliente));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await _api.ReadProblemAsync(response);
        Assert.Equal(ProblemBody.Validation, problem.Type);
        Assert.Equal(["Informe o nome da comanda."], problem.Errors!["nomeCliente"]);
    }

    [Fact(DisplayName = "001/CA-05: pedido com prato inativo é recusado com o nome do prato")]
    public async Task Post_InactiveDish_Returns400WithDishName()
    {
        // Its own dish, so disabling it never affects the seeded menu other tests use.
        var admin = factory.CreateApiClient();
        await admin.LoginAsAdminAsync();
        var criado = await admin.Http.PostAsJsonAsync("/api/prato",
            new CriarPratoDto($"Inativo {Guid.NewGuid():N}", "teste", 10, Categoria.Entradas), admin.Json);
        var prato = (await admin.ReadAsync<PratoRespostaDto>(criado))!;
        (await admin.Http.PatchAsync($"/api/prato/{prato.Id}/desativar", null)).EnsureSuccessStatusCode();

        var response = await _api.EnviarPedidoAsync(new CriarPedidoDto(
            await _api.PrimeiraMesaIdAsync(), ApiClient.ClienteUnico(), [new ItemPedidoDto(prato.Id, 1)]));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await _api.ReadProblemAsync(response);
        Assert.Equal(ProblemBody.BusinessRule, problem.Type);
        Assert.Equal($"O prato {prato.Nome} não está disponível.", problem.Detail);
    }

    [Fact(DisplayName = "001/CA-05: pedido com prato inexistente é recusado")]
    public async Task Post_UnknownDish_Returns404()
    {
        var response = await _api.EnviarPedidoAsync(new CriarPedidoDto(
            await _api.PrimeiraMesaIdAsync(), ApiClient.ClienteUnico(), [new ItemPedidoDto(Guid.NewGuid(), 1)]));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("O prato informado não existe.", (await _api.ReadProblemAsync(response)).Detail);
    }

    [Fact(DisplayName = "001/RN-03: pedido para mesa inexistente é recusado")]
    public async Task Post_UnknownTable_Returns404()
    {
        var response = await _api.EnviarPedidoAsync(await _api.MontarPedidoAsync(ApiClient.ClienteUnico(), Guid.NewGuid()));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("A mesa informada não existe.", (await _api.ReadProblemAsync(response)).Detail);
    }

    [Fact(DisplayName = "001/CA-06: o pedido criado pode ser consultado pelo id")]
    public async Task Get_ExistingOrder_Returns200()
    {
        var pedido = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var fetched = await _api.ObterPedidoAsync(pedido.Id);

        Assert.Equal(pedido.Id, fetched.Id);
        Assert.Equal(StatusPedido.Criado, fetched.Status);
    }

    [Fact(DisplayName = "001/CA-06: consultar pedido inexistente devolve não encontrado")]
    public async Task Get_UnknownOrder_Returns404()
    {
        var response = await _api.ObterPedidoRespostaAsync(Guid.NewGuid());

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ---- spec 003: validation

    private async Task<(HttpResponseMessage Response, string Cliente)> PostAsync(int quantidade = 1, string? observacao = null,
        string? cliente = null)
    {
        cliente ??= ApiClient.ClienteUnico();
        return (await _api.EnviarPedidoAsync(await _api.MontarPedidoAsync(cliente, quantidade: quantidade, observacao: observacao)), cliente);
    }

    private async Task AssertNothingSavedAsync(string cliente) =>
        Assert.Empty(await _api.ObterComandaAsync(await _api.PrimeiraMesaIdAsync(), cliente));

    [Fact(DisplayName = "003/CA-01: pedido no limite (20 unidades, observação de 200) é criado")]
    public async Task Post_AtTheLimits_Returns201()
    {
        var (response, _) = await PostAsync(quantidade: 20, observacao: new string('x', 200));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact(DisplayName = "003/CA-02: pedido sem nenhum item é recusado")]
    public async Task Post_WithoutItems_Returns400()
    {
        var cliente = ApiClient.ClienteUnico();
        var response = await _api.EnviarPedidoAsync(new CriarPedidoDto(await _api.PrimeiraMesaIdAsync(), cliente, []));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["O pedido precisa de pelo menos um item."], (await _api.ReadProblemAsync(response)).Errors!["itens"]);
        await AssertNothingSavedAsync(cliente);
    }

    [Theory(DisplayName = "003/CA-03: quantidade 0, negativa ou acima de 20 é recusada e nada é gravado")]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(21)]
    public async Task Post_QuantityOutOfRange_Returns400(int quantidade)
    {
        var (response, cliente) = await PostAsync(quantidade);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["A quantidade do item 1 vai de 1 a 20."], (await _api.ReadProblemAsync(response)).Errors!["itens[0].quantidade"]);
        await AssertNothingSavedAsync(cliente);
    }

    [Fact(DisplayName = "005/CA-03: alterar o pedido troca os itens e publica order.updated")]
    public async Task Put_ValidItems_ReplacesItems()
    {
        var pedido = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());
        var outroPrato = (await _api.ListarPratosAsync()).First(d => d.Ativo && d.Id != pedido.Itens[0].PratoId);

        var response = await _api.AtualizarPedidoAsync(pedido.Id,
            new AtualizarPedidoDto([new ItemPedidoDto(outroPrato.Id, 3, "sem cebola")]));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var item = Assert.Single((await _api.ObterPedidoAsync(pedido.Id)).Itens);
        Assert.Equal((outroPrato.Id, 3, "sem cebola"), (item.PratoId, item.Quantidade, item.Observacao));
        Assert.True(factory.Publisher.WasPublished("order.updated", pedido.Id.ToString()));
    }

    [Fact(DisplayName = "003/CA-03: alterar o pedido com quantidade 0 é recusado e o pedido não muda")]
    public async Task Put_QuantityZero_Returns400()
    {
        var pedido = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var response = await _api.Http.PutAsJsonAsync($"/api/pedido/{pedido.Id}",
            new AtualizarPedidoDto([new ItemPedidoDto(pedido.Itens[0].PratoId, 0)]), _api.Json);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("itens[0].quantidade", (await _api.ReadProblemAsync(response)).Errors!.Keys);
        Assert.Equal(1, (await _api.ObterPedidoAsync(pedido.Id)).Itens[0].Quantidade);
    }

    [Fact(DisplayName = "003/CA-04: observação com 201 caracteres é recusada com o limite de 200")]
    public async Task Post_NotesTooLong_Returns400()
    {
        var (response, _) = await PostAsync(observacao: new string('x', 201));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["A observação do item 1 pode ter no máximo 200 caracteres."],
            (await _api.ReadProblemAsync(response)).Errors!["itens[0].observacao"]);
    }

    [Fact(DisplayName = "003/CA-05: nome de comanda com 61 caracteres é recusado e com 60 é aceito")]
    public async Task Post_CustomerNameLength_Limit60()
    {
        var (tooLong, _) = await PostAsync(cliente: new string('a', 61));
        var (atLimit, _) = await PostAsync(cliente: $"{Guid.NewGuid():N}{new string('a', 28)}");

        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
        Assert.Equal(["O nome da comanda pode ter no máximo 60 caracteres."],
            (await _api.ReadProblemAsync(tooLong)).Errors!["nomeCliente"]);
        Assert.Equal(HttpStatusCode.Created, atLimit.StatusCode);
    }

    [Fact(DisplayName = "003/CA-06: sem nome e com quantidade 0, os dois problemas vêm de uma vez")]
    public async Task Post_SeveralProblems_AllReported()
    {
        var (response, _) = await PostAsync(quantidade: 0, cliente: "");

        Assert.Equal(["itens[0].quantidade", "nomeCliente"], (await _api.ReadProblemAsync(response)).Errors!.Keys.Order());
    }
}
