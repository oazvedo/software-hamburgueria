using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data;

public static class DatabaseSeeder
{
    /// <summary>Key of the Postgres advisory lock that serializes seeding across instances (spec 019).</summary>
    public const long SeedLockKey = 4_242_000_019;

    public static void Seed(AppDbContext context)
    {
        // Two instances starting together (a rolling deploy, a scaled API) must not both see an empty menu and seed
        // it twice: the check and the insert run under a transaction-scoped advisory lock.
        using var transaction = context.Database.BeginTransaction();
        context.Database.ExecuteSqlRaw("SELECT pg_advisory_xact_lock({0})", SeedLockKey);
        if (context.Pratos.Any()) return;

        var pratos = new[]
        {
            // Estagiários (Starters)
            new Prato("Bolinho de Estagiário", "Pequeno, barato e vem em grande quantidade. Serve pra qualquer coisa.", 12.90m, Categoria.Entradas),
            new Prato("Isca de Júnior Frita", "Crocante por fora, ainda aprendendo por dentro.", 16.50m, Categoria.Entradas),
            new Prato("Bruschetta Hello World", "O primeiro prato que todo estagiário aprende a montar.", 18.00m, Categoria.Entradas),

            // Monolitos & Microserviços (Hamburgers)
            new Prato("Burger Monolito", "Pilha generosa de carne. Difícil de escalar, mas resolve tudo sozinho.", 34.90m, Categoria.Hamburgueres),
            new Prato("Smash Microserviços", "Vários burgers pequenos que se comunicam muito bem entre si.", 39.90m, Categoria.Hamburgueres),
            new Prato("Combo Serverless", "Aparece só quando você chama e some depois. Você paga por mordida.", 32.00m, Categoria.Hamburgueres),
            new Prato("X-Tudo Legado", "Ninguém sabe direito como funciona, mas está em produção há 10 anos. Não mexa.", 42.00m, Categoria.Hamburgueres),

            // Clean Code / Refactor (Salads)
            new Prato("Salada Clean Code", "Sem gambiarra, bem indentada e fácil de manter.", 26.90m, Categoria.Saladas),
            new Prato("Bowl Refactor", "Os mesmos ingredientes de ontem, reorganizados até ficar elegante.", 28.50m, Categoria.Saladas),
            new Prato("Wrap DRY", "Don't Repeat Yourself: cada ingrediente aparece uma vez só.", 24.90m, Categoria.Saladas),

            // Chopp por Cargo & Combustível (Drinks)
            new Prato("Chopp Estagiário", "150ml. Copo americano, que é o que cabe no orçamento.", 6.00m, Categoria.Bebidas),
            new Prato("Chopp Júnior", "300ml. Já dá pra comemorar o primeiro deploy sem quebrar nada.", 10.00m, Categoria.Bebidas),
            new Prato("Chopp Pleno", "500ml. Pint cheia: você já sabe o que está fazendo.", 14.00m, Categoria.Bebidas),
            new Prato("Chopp Sênior", "700ml. Caneca respeitável pra quem revisa o PR dos outros.", 18.00m, Categoria.Bebidas),
            new Prato("Chopp Tech Lead", "1 litro. Metade é pra aguentar as reuniões de alinhamento.", 26.00m, Categoria.Bebidas),
            new Prato("Chopp Arquiteto", "Torre de 3 litros. Os diagramas ficam mais abstratos a cada gole.", 70.00m, Categoria.Bebidas),
            new Prato("Black Coffee (sem açúcar)", "Amargo como a alma do dev na sexta às 18h.", 8.00m, Categoria.Bebidas),
            new Prato("Energético Deploy Sexta", "500ml de coragem pra subir em produção antes do fim de semana.", 14.00m, Categoria.Bebidas),

            // Deploy em Produção (Dessert)
            new Prato("Brownie Merge Conflict", "Duas massas que não queriam se juntar, resolvidas no capricho.", 19.90m, Categoria.Sobremesas),
            new Prato("Pudim CI/CD", "Passou em todos os testes e foi entregue liso, sem furos.", 17.50m, Categoria.Sobremesas),
        };

        context.Pratos.AddRange(pratos);

        if (!context.Mesas.Any())
        {
            var mesas = Enumerable.Range(1, 8).Select(i => new Mesa($"Mesa {i:D2}")).ToArray();
            context.Mesas.AddRange(mesas);
        }

        context.SaveChanges();
        transaction.Commit();
    }
}
