using System.Net;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class ComandaEndpointsTests(HamgueriaApiFactory factory)
{
    private readonly ApiClient _api = factory.CreateApiClient();

    [Fact(DisplayName = "001/CA-07: a comanda reúne todos os pedidos do mesmo nome na mesa, sem diferenciar maiúsculas")]
    public async Task GetComanda_SameNameAnyCase_ReturnsAllOrders()
    {
        var cliente = ApiClient.ClienteUnico("ana");
        var first = await _api.CriarPedidoAsync(cliente);
        var second = await _api.CriarPedidoAsync(cliente.ToUpperInvariant());

        var comanda = await _api.ObterComandaAsync(first.MesaId, cliente);

        Assert.Equal([first.Id, second.Id], comanda.Select(o => o.Id));
    }

    [Fact(DisplayName = "001/CA-07: a comanda de outra pessoa da mesa não aparece na minha")]
    public async Task GetComanda_OtherCustomer_IsNotIncluded()
    {
        var mine = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());
        await _api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var comanda = await _api.ObterComandaAsync(mine.MesaId, mine.NomeCliente);

        Assert.Equal(mine.Id, Assert.Single(comanda).Id);
    }

    [Fact(DisplayName = "001/CA-07: a mesa mostra os pedidos de todas as comandas dela")]
    public async Task GetTableOrders_ReturnsEveryComandaOfTheTable()
    {
        var ana = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());
        var bia = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var pedidos = await _api.ListarPedidosDaMesaAsync(ana.MesaId);

        Assert.Contains(pedidos, o => o.Id == ana.Id);
        Assert.Contains(pedidos, o => o.Id == bia.Id);
    }

    [Fact(DisplayName = "001/CA-08: fechar a comanda marca os pedidos dela como fechados")]
    public async Task Close_OpenComanda_MarksOrdersClosed()
    {
        var pedido = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var response = await _api.FecharComandaAsync(pedido.MesaId, pedido.NomeCliente);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var comanda = await _api.ObterComandaAsync(pedido.MesaId, pedido.NomeCliente);
        Assert.True(Assert.Single(comanda).ComandaFechada);
    }

    [Fact(DisplayName = "001/CA-08: pedido novo com o mesmo nome depois do fechamento abre comanda nova")]
    public async Task Order_AfterClosing_OpensNewComanda()
    {
        var old = await _api.CriarPedidoAsync(ApiClient.ClienteUnico());
        (await _api.FecharComandaAsync(old.MesaId, old.NomeCliente)).EnsureSuccessStatusCode();

        var fresh = await _api.CriarPedidoAsync(old.NomeCliente, old.MesaId);

        var comanda = await _api.ObterComandaAsync(old.MesaId, old.NomeCliente);
        Assert.True(comanda.Single(o => o.Id == old.Id).ComandaFechada);
        Assert.False(comanda.Single(o => o.Id == fresh.Id).ComandaFechada);
    }

    [Fact(DisplayName = "001/CA-08: fechar comanda sem nome é recusado")]
    public async Task Close_WithoutCustomerName_Returns400()
    {
        var response = await _api.FecharComandaAsync(await _api.PrimeiraMesaIdAsync(), " ");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["Informe o nome da comanda."], (await _api.ReadProblemAsync(response)).Errors!["customerName"]);
    }

    [Fact(DisplayName = "003/CA-05: fechar comanda com nome de 61 caracteres é recusado")]
    public async Task Close_NameTooLong_Returns400()
    {
        var response = await _api.FecharComandaAsync(await _api.PrimeiraMesaIdAsync(), new string('a', 61));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("customerName", (await _api.ReadProblemAsync(response)).Errors!.Keys);
    }

    [Fact(DisplayName = "003/CA-05: consultar comanda sem nome é recusado no formato padrão")]
    public async Task GetComanda_WithoutCustomer_Returns400()
    {
        var response = await _api.Http.GetAsync($"/api/order/comanda?tableId={await _api.PrimeiraMesaIdAsync()}&customer=");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("customer", (await _api.ReadProblemAsync(response)).Errors!.Keys);
    }
}
