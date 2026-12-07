using System.Net;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class DonoPedidoTests(HamgueriaApiFactory factory)
{
    [Fact(DisplayName = "012/CA-01: criar o pedido devolve o token de dono uma vez; consultar não devolve")]
    public async Task Create_ReturnsOwnerToken_OnlyOnce()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));

        Assert.False(string.IsNullOrEmpty(pedido.TokenDono));
        Assert.Null((await api.ObterPedidoAsync(pedido.Id)).TokenDono);
    }

    [Fact(DisplayName = "012/CA-02: com o token de dono, o cliente cancela e altera o próprio pedido")]
    public async Task Owner_CanUpdateAndCancel()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));

        Assert.Equal(HttpStatusCode.OK, (await api.AtualizarPedidoAsync(pedido.Id, new AtualizarPedidoDto([new ItemPedidoDto(pedido.Itens[0].PratoId, 2)]))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await api.CancelarAsync(pedido.Id)).StatusCode);
    }

    [Theory(DisplayName = "012/CA-03 (falha): sem token, ou com o token de outro pedido, alterar e cancelar são negados")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Stranger_IsForbidden(bool withAnotherOrdersToken)
    {
        var owner = factory.CreateApiClient();
        var pedido = await owner.CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));
        var stranger = factory.CreateApiClient();
        var token = "";
        if (withAnotherOrdersToken)
        {
            var other = await stranger.CriarPedidoAsync(ApiClient.ClienteUnico("Outro"));
            token = stranger.TokenDonoDe(other.Id)!;
        }

        var cancel = await stranger.CancelarAsync(pedido.Id, token);
        var update = await stranger.AtualizarPedidoAsync(pedido.Id, new AtualizarPedidoDto([new ItemPedidoDto(pedido.Itens[0].PratoId, 3)]), token);

        Assert.Equal(HttpStatusCode.Forbidden, cancel.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, update.StatusCode);
        Assert.Contains("Só quem fez o pedido", (await stranger.ReadProblemAsync(cancel)).Detail);
        var after = await owner.ObterPedidoAsync(pedido.Id);
        Assert.Equal(StatusPedido.Criado, after.Status);
        Assert.Equal(pedido.Itens[0].Quantidade, after.Itens[0].Quantidade);
    }

    [Fact(DisplayName = "012/CA-02: a cozinha cancela qualquer pedido, sem token")]
    public async Task Kitchen_CancelsWithoutToken()
    {
        var pedido = await factory.CreateApiClient().CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();

        Assert.Equal(HttpStatusCode.NoContent, (await kitchen.CancelarAsync(pedido.Id, "")).StatusCode);
    }

    [Fact(DisplayName = "012/CA-05 (falha): pedido servido não pode ser cancelado, alterado nem voltar de status")]
    public async Task ServedOrder_IsFinal()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();
        (await kitchen.MudarStatusAsync(pedido.Id, StatusPedido.Pronto)).EnsureSuccessStatusCode();

        var cancel = await api.CancelarAsync(pedido.Id);
        var update = await api.AtualizarPedidoAsync(pedido.Id, new AtualizarPedidoDto([new ItemPedidoDto(pedido.Itens[0].PratoId, 1)]));
        var back = await kitchen.MudarStatusAsync(pedido.Id, StatusPedido.Criado);

        Assert.Equal(HttpStatusCode.BadRequest, cancel.StatusCode);
        Assert.Equal("Um pedido já servido não pode ser cancelado.", (await api.ReadProblemAsync(cancel)).Detail);
        Assert.Equal(HttpStatusCode.BadRequest, update.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, back.StatusCode);
        Assert.Equal("Um pedido já servido não muda mais de status.", (await kitchen.ReadProblemAsync(back)).Detail);
        Assert.Equal(StatusPedido.Pronto, (await api.ObterPedidoAsync(pedido.Id)).Status);
    }

    [Fact(DisplayName = "012/CA-05 (falha): pedido cancelado não volta para produção")]
    public async Task CancelledOrder_IsFinal()
    {
        var api = factory.CreateApiClient();
        var pedido = await api.CriarPedidoAsync(ApiClient.ClienteUnico("Dono"));
        (await api.CancelarAsync(pedido.Id)).EnsureSuccessStatusCode();
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();

        var response = await kitchen.MudarStatusAsync(pedido.Id, StatusPedido.Pronto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(StatusPedido.Cancelado, (await api.ObterPedidoAsync(pedido.Id)).Status);
    }
}
