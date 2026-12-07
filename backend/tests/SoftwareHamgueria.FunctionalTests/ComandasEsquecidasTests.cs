using System.Net;
using System.Net.Http.Json;
using Npgsql;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class ComandasEsquecidasTests(HamgueriaApiFactory factory)
{
    private async Task OrderAtAsync(Guid mesaId, string cliente, TimeSpan age)
    {
        await using var db = new NpgsqlConnection(factory.ConnectionString);
        await db.OpenAsync();
        await using var insert = new NpgsqlCommand("""
            INSERT INTO "Pedidos" ("Id", "MesaId", "NomeCliente", "Status", "CriadoEm", "AtualizadoEm")
            VALUES (gen_random_uuid(), @t, @c, @s, now() - @age, now() - @age)
            """, db);
        insert.Parameters.AddWithValue("t", mesaId);
        insert.Parameters.AddWithValue("c", cliente);
        insert.Parameters.AddWithValue("s", (int)StatusPedido.Pronto);
        insert.Parameters.AddWithValue("age", age);
        await insert.ExecuteNonQueryAsync();
    }

    [Fact(DisplayName = "025/CA-01, CA-02: comanda aberta parada há horas aparece para a cozinha; recente ou fechada, não")]
    public async Task IdleComandas_AreListed()
    {
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();
        var mesa = await kitchen.PrimeiraMesaIdAsync();
        var forgotten = ApiClient.ClienteUnico("Esquecida");
        var recent = ApiClient.ClienteUnico("Recente");
        var closed = ApiClient.ClienteUnico("Fechada");
        await OrderAtAsync(mesa, forgotten, TimeSpan.FromDays(3)); // older than the kitchen list's 24 h window
        await OrderAtAsync(mesa, recent, TimeSpan.FromHours(1));
        await OrderAtAsync(mesa, closed, TimeSpan.FromHours(10));
        (await kitchen.FecharComandaAsync(mesa, closed)).EnsureSuccessStatusCode();

        var idle = (await kitchen.Http.GetFromJsonAsync<List<ComandaEsquecidaDto>>("/api/pedido/comandas/esquecidas?horas=6", kitchen.Json))!;

        var item = Assert.Single(idle, c => c.NomeCliente == forgotten);
        Assert.Equal(1, item.Pedidos);
        Assert.False(string.IsNullOrEmpty(item.NomeMesa));
        Assert.DoesNotContain(idle, c => c.NomeCliente == recent);
        Assert.DoesNotContain(idle, c => c.NomeCliente == closed);
    }

    [Fact(DisplayName = "025/CA-02 (falha): \"Ana\" e \"ana\" são a mesma comanda; um pedido recente de qualquer uma a tira do aviso")]
    public async Task IdleComandas_IgnoreNameCase()
    {
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();
        var mesa = await kitchen.PrimeiraMesaIdAsync();
        var nome = ApiClient.ClienteUnico("Caixa");
        await OrderAtAsync(mesa, nome, TimeSpan.FromHours(10));
        await OrderAtAsync(mesa, nome.ToLowerInvariant(), TimeSpan.FromHours(1));

        var idle = (await kitchen.Http.GetFromJsonAsync<List<ComandaEsquecidaDto>>("/api/pedido/comandas/esquecidas?horas=6", kitchen.Json))!;

        Assert.DoesNotContain(idle, c => string.Equals(c.NomeCliente, nome, StringComparison.OrdinalIgnoreCase));
    }

    [Fact(DisplayName = "025/CA-01: comanda fechada e reaberta conta só os pedidos depois do fechamento")]
    public async Task IdleComandas_CountOnlyAfterClosing()
    {
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();
        var mesa = await kitchen.PrimeiraMesaIdAsync();
        var nome = ApiClient.ClienteUnico("Reaberta");
        await OrderAtAsync(mesa, nome, TimeSpan.FromHours(30));
        await OrderAtAsync(mesa, nome, TimeSpan.FromHours(29));
        (await kitchen.FecharComandaAsync(mesa, nome)).EnsureSuccessStatusCode();
        // The closing is "now": an order after it must be newer, so move the closing back first.
        await using (var db = new NpgsqlConnection(factory.ConnectionString))
        {
            await db.OpenAsync();
            await using var back = new NpgsqlCommand("""UPDATE "FechamentosComanda" SET "FechadoEm" = now() - interval '20 hours' WHERE "NomeCliente" = @n""", db);
            back.Parameters.AddWithValue("n", nome);
            await back.ExecuteNonQueryAsync();
        }
        await OrderAtAsync(mesa, nome, TimeSpan.FromHours(8));

        var idle = (await kitchen.Http.GetFromJsonAsync<List<ComandaEsquecidaDto>>("/api/pedido/comandas/esquecidas?horas=6", kitchen.Json))!;

        Assert.Equal(1, Assert.Single(idle, c => c.NomeCliente == nome).Pedidos);
    }

    [Fact(DisplayName = "025/CA-03 (falha): sem login da cozinha, a lista é negada; horas fora de 1 a 72, recusadas")]
    public async Task IdleComandas_Guards()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateApiClient().Http.GetAsync("/api/pedido/comandas/esquecidas")).StatusCode);
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();

        var response = await kitchen.Http.GetAsync("/api/pedido/comandas/esquecidas?horas=0");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["As horas vão de 1 a 72."], (await kitchen.ReadProblemAsync(response)).Errors!["horas"]);
    }
}
