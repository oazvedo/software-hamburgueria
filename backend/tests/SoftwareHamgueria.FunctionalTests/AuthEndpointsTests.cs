using System.Net;
using System.Net.Http.Json;
using SoftwareHamgueria.Application.DTOs.Auth;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class AuthEndpointsTests(HamgueriaApiFactory factory)
{
    [Fact(DisplayName = "001/CA-09: sem login, a lista completa de pedidos da cozinha é negada")]
    public async Task GetAllOrders_WithoutToken_Returns401()
    {
        var response = await factory.CreateApiClient().Http.GetAsync("/api/order");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact(DisplayName = "001/CA-10: credenciais erradas da cozinha são negadas")]
    public async Task Login_WrongPassword_Returns401()
    {
        var response = await factory.CreateApiClient().LoginAsync(ApiClient.AdminUsername, "senha-errada");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact(DisplayName = "001/CA-10: credenciais certas da cozinha devolvem um token válido")]
    public async Task Login_RightPassword_ReturnsToken()
    {
        var api = factory.CreateApiClient();

        var response = await api.LoginAsync(ApiClient.AdminUsername, ApiClient.AdminPassword);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var token = (await api.ReadAsync<TokenResponseDto>(response))!;
        Assert.False(string.IsNullOrWhiteSpace(token.Token));
        Assert.True(token.ExpiresAt > DateTime.UtcNow);
    }

    [Fact(DisplayName = "001/CA-11: a cozinha autenticada vê o pedido e o finaliza, e o cliente vê o novo estado")]
    public async Task Kitchen_FinishesOrder_CustomerSeesDone()
    {
        var cliente = factory.CreateApiClient();
        var pedido = await cliente.CriarPedidoAsync(ApiClient.ClienteUnico());
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();

        var all = await kitchen.Http.GetFromJsonAsync<List<PedidoRespostaDto>>("/api/order", kitchen.Json);
        var response = await kitchen.MudarStatusAsync(pedido.Id, StatusPedido.Pronto);

        Assert.Contains(all!, o => o.Id == pedido.Id);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(StatusPedido.Pronto, (await cliente.ObterPedidoAsync(pedido.Id)).Status);
    }

    [Fact(DisplayName = "001/CA-11: cancelar um pedido muda o estado para cancelado e gera o evento")]
    public async Task Cancel_Order_CustomerSeesCancelled()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var response = await api.CancelarAsync(pedido.Id);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(StatusPedido.Cancelado, (await api.ObterPedidoAsync(pedido.Id)).Status);
        Assert.True(factory.Publisher.WasPublished("order.cancelled", pedido.Id.ToString()));
    }

    [Fact(DisplayName = "001/CA-09: sem login, mudar o status do pedido é negado")]
    public async Task SetStatus_WithoutToken_Returns401()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico());

        var response = await api.MudarStatusAsync(pedido.Id, StatusPedido.Pronto);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(StatusPedido.Criado, (await api.ObterPedidoAsync(pedido.Id)).Status);
    }
}
