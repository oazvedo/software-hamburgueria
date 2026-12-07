using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class PrecoPratoEndpointsTests(HamgueriaApiFactory factory)
{
    [Fact(DisplayName = "016/CA-01: o preço gravado volta exatamente igual, sem resto de ponto flutuante")]
    public async Task Price_RoundTripsExactly()
    {
        var admin = factory.CreateApiClient();
        await admin.LoginAsAdminAsync();

        var criado = await admin.Http.PostAsJsonAsync("/api/prato",
            new CriarPratoDto($"Preço {Guid.NewGuid():N}"[..30], "teste", 19.99m, Categoria.Bebidas), admin.Json);
        Assert.Equal(HttpStatusCode.Created, criado.StatusCode);
        var id = (await admin.ReadAsync<PratoRespostaDto>(criado))!.Id;

        var raw = await admin.Http.GetStringAsync($"/api/prato/{id}");
        Assert.Equal(19.99m, JsonDocument.Parse(raw).RootElement.GetProperty("preco").GetDecimal());
        Assert.Contains("\"preco\":19.99", raw);
    }

    [Fact(DisplayName = "016/CA-02 (falha): preço com 3 casas é recusado pela API")]
    public async Task Price_WithThreePlaces_Returns400()
    {
        var admin = factory.CreateApiClient();
        await admin.LoginAsAdminAsync();

        var response = await admin.Http.PostAsJsonAsync("/api/prato",
            new CriarPratoDto("Prato com centavo quebrado", "teste", 19.999m, Categoria.Bebidas), admin.Json);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("preco", (await admin.ReadProblemAsync(response)).Errors!.Keys, StringComparer.OrdinalIgnoreCase);
    }

    [Fact(DisplayName = "016/CA-03: três itens de R$ 0,10 somam R$ 0,30 exatos, pelo pedido de verdade")]
    public async Task OrderTotal_IsExact()
    {
        var admin = factory.CreateApiClient();
        await admin.LoginAsAdminAsync();
        var criado = await admin.Http.PostAsJsonAsync("/api/prato",
            new CriarPratoDto($"Dez centavos {Guid.NewGuid():N}"[..30], "teste", 0.10m, Categoria.Bebidas), admin.Json);
        var prato = (await admin.ReadAsync<PratoRespostaDto>(criado))!;
        var cliente = factory.CreateApiClient();

        var response = await cliente.EnviarPedidoAsync(new SoftwareHamgueria.Application.DTOs.Pedido.CriarPedidoDto(
            await cliente.PrimeiraMesaIdAsync(), ApiClient.ClienteUnico("Centavo"),
            [new SoftwareHamgueria.Application.DTOs.Pedido.ItemPedidoDto(prato.Id, 3)]));
        var pedido = (await cliente.ReadAsync<SoftwareHamgueria.Application.DTOs.Pedido.PedidoRespostaDto>(response))!;

        var item = Assert.Single(pedido.Itens);
        Assert.Equal(0.10m, item.Preco);
        Assert.Equal(0.30m, item.Preco * item.Quantidade);
        // With double this sum is 0.30000000000000004; the API's own type makes it exact.
        Assert.Equal(0.30m, pedido.Itens.Sum(i => i.Preco * i.Quantidade));
    }
}
