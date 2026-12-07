using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data;
using SoftwareHamgueria.Infrastructure.Repositories;
using Testcontainers.PostgreSql;

namespace SoftwareHamgueria.FunctionalTests;

/// <summary>
/// Spec 027, T08: a base criada antes da renomeação passa para os nomes em português sem perder nada. Cada teste usa
/// uma base própria, migrada até a migration anterior e preenchida por SQL com os nomes antigos.
/// </summary>
public sealed class MigrationRenomearTests : IAsyncLifetime
{
    private const string Anterior = "20261031235333_IdsGeneratedByDomain";
    private const string Renomear = "20261207181059_RenomearParaPortugues";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:16-alpine").Build();

    private readonly Guid _mesa = Guid.NewGuid();
    private readonly Guid _prato = Guid.NewGuid();
    private readonly Guid _pedido = Guid.NewGuid();
    private readonly Guid _item = Guid.NewGuid();

    public async ValueTask InitializeAsync() => await _postgres.StartAsync();

    public async ValueTask DisposeAsync() => await _postgres.DisposeAsync();

    [Fact(DisplayName = "027/CA-03: pedidos, itens, pratos, mesas e comandas fechadas de antes continuam iguais depois da renomeação")]
    public async Task Renomear_PreservaOsDados()
    {
        await MigrarAteAsync(Anterior);
        await InserirComNomesAntigosAsync();

        await MigrarAteAsync(Renomear);

        await using var db = NovoContexto();
        var pedido = await db.Pedidos.Include(p => p.Mesa).Include(p => p.Itens).ThenInclude(i => i.Prato)
            .SingleAsync(p => p.Id == _pedido);
        Assert.Equal("Ana", pedido.NomeCliente);
        Assert.Equal(StatusPedido.Pronto, pedido.Status);
        Assert.Equal("hash-do-dono", pedido.HashTokenDono);
        Assert.Equal("Mesa Legada", pedido.Mesa.Nome);
        var item = Assert.Single(pedido.Itens);
        Assert.Equal((_item, 2, "sem cebola"), (item.Id, item.Quantidade, item.Observacao));
        Assert.Equal(("Burger Legado", 34.90m, Categoria.Hamburgueres, true),
            (item.Prato.Nome, item.Prato.Preco, item.Prato.Categoria, item.Prato.Ativo));
        var fechamento = await db.FechamentosComanda.SingleAsync(f => f.MesaId == _mesa);
        Assert.Equal("Ana", fechamento.NomeCliente);
    }

    [Fact(DisplayName = "027/CA-04 (falha): se a renomeação falha no meio, a base fica como estava")]
    public async Task Renomear_FalhaNoMeio_VoltaTudo()
    {
        await MigrarAteAsync(Anterior);
        await InserirComNomesAntigosAsync();
        // Uma tabela com o nome novo de uma das tabelas faz o RENAME falhar depois de outros já terem rodado.
        await ExecutarAsync("""CREATE TABLE "ItensPedido" ("Id" uuid);""");

        await Assert.ThrowsAnyAsync<PostgresException>(() => MigrarAteAsync(Renomear));

        Assert.Equal(1L, await EscalarAsync("""SELECT count(*) FROM "Orders" WHERE "CustomerName" = 'Ana'"""));
        Assert.Equal(1L, await EscalarAsync("""SELECT count(*) FROM "Dishes" WHERE "Name" = 'Burger Legado'"""));
        Assert.Equal(0L, await EscalarAsync("""SELECT count(*) FROM information_schema.tables WHERE table_name = 'Pedidos'"""));
        Assert.Equal(0L, await EscalarAsync($"""SELECT count(*) FROM "__EFMigrationsHistory" WHERE "MigrationId" = '{Renomear}'"""));
    }

    [Fact(DisplayName = "027/CA-11: o histórico de alterações traz o que mudou antes e depois da renomeação")]
    public async Task Renomear_AuditoriaContinuaLegivel()
    {
        await MigrarAteAsync(Anterior);
        await InserirComNomesAntigosAsync();
        await ExecutarAsync($"""UPDATE "Orders" SET "Status" = 2 WHERE "Id" = '{_pedido}'""");

        await MigrarAteAsync(Renomear);
        // Só a data de atualização: o trigger recriado ignora a coluna nova e não grava nada.
        await ExecutarAsync($"""UPDATE "Pedidos" SET "AtualizadoEm" = now() WHERE "Id" = '{_pedido}'""");
        await ExecutarAsync($"""UPDATE "Pedidos" SET "Status" = 3 WHERE "Id" = '{_pedido}'""");

        await using var db = NovoContexto();
        var historico = await new AuditRepository(db).FindAsync("Pedidos", _pedido.ToString(), 0, 50);
        var mudancas = historico.Where(e => e.Operation == "UPDATE").OrderBy(e => e.Id).ToList();
        Assert.Equal(["Orders", "Pedidos"], mudancas.Select(e => e.TableName));
        Assert.All(mudancas, e => Assert.Equal(["Status"], e.ChangedFields));
        Assert.Contains(historico, e => e.Operation == "INSERT" && e.TableName == "Orders");
    }

    private AppDbContext NovoContexto() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(_postgres.GetConnectionString()).Options);

    private async Task MigrarAteAsync(string migration)
    {
        await using var db = NovoContexto();
        await db.GetService<IMigrator>().MigrateAsync(migration);
    }

    private Task InserirComNomesAntigosAsync() => ExecutarAsync($"""
        INSERT INTO "Tables" ("Id", "TableName", "IsActive", "CreatedAt", "UpdatedAt")
            VALUES ('{_mesa}', 'Mesa Legada', true, now(), now());
        INSERT INTO "Dishes" ("Id", "Name", "Description", "Price", "Category", "IsActive", "CreatedAt", "UpdatedAt")
            VALUES ('{_prato}', 'Burger Legado', 'De antes da renomeação', 34.90, 1, true, now(), now());
        INSERT INTO "Orders" ("Id", "TableId", "CustomerName", "Status", "OwnerTokenHash", "CreatedAt", "UpdatedAt")
            VALUES ('{_pedido}', '{_mesa}', 'Ana', 3, 'hash-do-dono', now(), now());
        INSERT INTO "OrderItems" ("Id", "OrderId", "DishId", "Quantity", "Notes")
            VALUES ('{_item}', '{_pedido}', '{_prato}', 2, 'sem cebola');
        INSERT INTO "ComandaClosures" ("Id", "TableId", "CustomerName", "ClosedAt")
            VALUES (gen_random_uuid(), '{_mesa}', 'Ana', now());
        """);

    private async Task ExecutarAsync(string sql)
    {
        await using var conexao = new NpgsqlConnection(_postgres.GetConnectionString());
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexao);
        await comando.ExecuteNonQueryAsync();
    }

    private async Task<long> EscalarAsync(string sql)
    {
        await using var conexao = new NpgsqlConnection(_postgres.GetConnectionString());
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexao);
        return Convert.ToInt64(await comando.ExecuteScalarAsync());
    }
}
