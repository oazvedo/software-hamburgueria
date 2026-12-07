using System.Net.Http.Json;
using Npgsql;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.FunctionalTests.Infrastructure;

namespace SoftwareHamgueria.FunctionalTests;

public class KitchenListTests(HamgueriaApiFactory factory)
{
    private async Task<Guid> InsertOrderAsync(string cliente, int status, TimeSpan age)
    {
        var id = Guid.NewGuid();
        var mesaId = await factory.CreateApiClient().PrimeiraMesaIdAsync();
        await using var db = new NpgsqlConnection(factory.ConnectionString);
        await db.OpenAsync();
        await using var insert = new NpgsqlCommand("""
            INSERT INTO "Pedidos" ("Id", "MesaId", "NomeCliente", "Status", "CriadoEm", "AtualizadoEm")
            VALUES (@id, @table, @customer, @status, now() - @age, now() - @age)
            """, db);
        insert.Parameters.AddWithValue("id", id);
        insert.Parameters.AddWithValue("table", mesaId);
        insert.Parameters.AddWithValue("customer", cliente);
        insert.Parameters.AddWithValue("status", status);
        insert.Parameters.AddWithValue("age", age);
        await insert.ExecuteNonQueryAsync();
        return id;
    }

    [Fact(DisplayName = "020/CA-01, CA-02: a cozinha vê os pedidos em andamento de qualquer idade e os finalizados das últimas 24 h")]
    public async Task KitchenList_IsBounded()
    {
        // Stored as the enum's int: the test reads it from the enum instead of hard-coding the order.
        var oldActive = await InsertOrderAsync(ApiClient.ClienteUnico("Velho"), (int)StatusPedido.Criado, TimeSpan.FromDays(3));
        var oldDone = await InsertOrderAsync(ApiClient.ClienteUnico("Velho"), (int)StatusPedido.Pronto, TimeSpan.FromDays(3));
        var recentDone = await InsertOrderAsync(ApiClient.ClienteUnico("Recente"), (int)StatusPedido.Pronto, TimeSpan.FromHours(2));
        var kitchen = factory.CreateApiClient();
        await kitchen.LoginAsAdminAsync();

        var ids = (await kitchen.Http.GetFromJsonAsync<List<PedidoRespostaDto>>("/api/pedido", kitchen.Json))!.Select(o => o.Id).ToList();

        Assert.Contains(oldActive, ids);
        Assert.Contains(recentDone, ids);
        Assert.DoesNotContain(oldDone, ids);
    }

    [Fact(DisplayName = "020/CA-03: com mais de 500 pedidos em andamento, a cozinha recebe exatamente os 500 mais recentes")]
    public async Task KitchenList_IsCappedAt500_NewestFirst()
    {
        // Own database: 520 extra active orders would crowd the shared one the other tests read.
        await using var isolated = new HamgueriaApiFactory();
        await isolated.InitializeAsync();
        var kitchen = isolated.CreateApiClient();
        var mesaId = await kitchen.PrimeiraMesaIdAsync();
        await using (var db = new NpgsqlConnection(isolated.ConnectionString))
        {
            await db.OpenAsync();
            // i minutes ago: i = 1 is the newest, i = 520 the oldest.
            await using var insert = new NpgsqlCommand("""
                INSERT INTO "Pedidos" ("Id", "MesaId", "NomeCliente", "Status", "CriadoEm", "AtualizadoEm")
                SELECT gen_random_uuid(), @table, 'Lote ' || i, @status, now() - make_interval(mins => i), now() - make_interval(mins => i)
                FROM generate_series(1, 520) AS i
                """, db);
            insert.Parameters.AddWithValue("table", mesaId);
            insert.Parameters.AddWithValue("status", (int)StatusPedido.Criado);
            await insert.ExecuteNonQueryAsync();
        }
        await kitchen.LoginAsAdminAsync();

        var names = (await kitchen.Http.GetFromJsonAsync<List<PedidoRespostaDto>>("/api/pedido", kitchen.Json))!.Select(o => o.NomeCliente).ToList();

        Assert.Equal(SoftwareHamgueria.Application.Services.PedidoService.KitchenMaxOrders, names.Count);
        Assert.Equal("Lote 1", names[0]);
        Assert.Contains("Lote 500", names);
        Assert.DoesNotContain("Lote 501", names);
        Assert.DoesNotContain("Lote 520", names);
    }
}
