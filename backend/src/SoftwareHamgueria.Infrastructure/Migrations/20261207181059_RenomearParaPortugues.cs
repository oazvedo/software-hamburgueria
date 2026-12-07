using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SoftwareHamgueria.Infrastructure.Migrations
{
    /// <summary>
    /// Spec 027 (ADR 0032): tabelas, colunas, índices e restrições do domínio passam para português. Só renomeia:
    /// nenhum dado é apagado nem copiado. O EF roda a migration numa transação e o DDL do PostgreSQL é transacional,
    /// então uma falha no meio volta tudo. O trigger de auditoria acompanha a tabela no RENAME, mas o argumento dele
    /// (a coluna ignorada) é texto: ele é recriado com o nome novo. O histórico em <c>audit.change_log</c> fica como foi
    /// gravado, com os nomes antigos.
    /// </summary>
    public partial class RenomearParaPortugues : Migration
    {
        private static readonly (string Antiga, string Nova, (string Antiga, string Nova)[] Colunas)[] Tabelas =
        [
            ("Dishes", "Pratos", [("Name", "Nome"), ("Description", "Descricao"), ("Price", "Preco"), ("Category", "Categoria"), ("IsActive", "Ativo"), ("CreatedAt", "CriadoEm"), ("UpdatedAt", "AtualizadoEm")]),
            ("Tables", "Mesas", [("TableName", "Nome"), ("IsActive", "Ativo"), ("CreatedAt", "CriadoEm"), ("UpdatedAt", "AtualizadoEm")]),
            ("Orders", "Pedidos", [("TableId", "MesaId"), ("CustomerName", "NomeCliente"), ("OwnerTokenHash", "HashTokenDono"), ("CreatedAt", "CriadoEm"), ("UpdatedAt", "AtualizadoEm")]),
            ("OrderItems", "ItensPedido", [("OrderId", "PedidoId"), ("DishId", "PratoId"), ("Quantity", "Quantidade"), ("Notes", "Observacao")]),
            ("ComandaClosures", "FechamentosComanda", [("TableId", "MesaId"), ("CustomerName", "NomeCliente"), ("ClosedAt", "FechadoEm")]),
        ];

        private static readonly (string Tabela, string Antigo, string Novo)[] Indices =
        [
            ("Pedidos", "IX_Orders_TableId", "IX_Pedidos_MesaId"),
            ("ItensPedido", "IX_OrderItems_OrderId", "IX_ItensPedido_PedidoId"),
            ("ItensPedido", "IX_OrderItems_DishId", "IX_ItensPedido_PratoId"),
            ("FechamentosComanda", "IX_ComandaClosures_TableId_CustomerName", "IX_FechamentosComanda_MesaId_NomeCliente"),
        ];

        // Chaves primárias e estrangeiras. Renomear a PK renomeia também o índice dela.
        private static readonly (string Tabela, string Antiga, string Nova)[] Restricoes =
        [
            ("Pratos", "PK_Dishes", "PK_Pratos"),
            ("Mesas", "PK_Tables", "PK_Mesas"),
            ("Pedidos", "PK_Orders", "PK_Pedidos"),
            ("ItensPedido", "PK_OrderItems", "PK_ItensPedido"),
            ("FechamentosComanda", "PK_ComandaClosures", "PK_FechamentosComanda"),
            ("Pedidos", "FK_Orders_Tables_TableId", "FK_Pedidos_Mesas_MesaId"),
            ("ItensPedido", "FK_OrderItems_Orders_OrderId", "FK_ItensPedido_Pedidos_PedidoId"),
            ("ItensPedido", "FK_OrderItems_Dishes_DishId", "FK_ItensPedido_Pratos_PratoId"),
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var (antiga, nova, colunas) in Tabelas)
            {
                migrationBuilder.RenameTable(name: antiga, newName: nova);
                foreach (var (colunaAntiga, colunaNova) in colunas)
                    migrationBuilder.RenameColumn(name: colunaAntiga, table: nova, newName: colunaNova);
            }
            foreach (var (tabela, antigo, novo) in Indices)
                migrationBuilder.RenameIndex(name: antigo, table: tabela, newName: novo);
            foreach (var (tabela, antiga, nova) in Restricoes)
                migrationBuilder.Sql($"""ALTER TABLE "{tabela}" RENAME CONSTRAINT "{antiga}" TO "{nova}";""");
            foreach (var (_, nova, _) in Tabelas)
                RecriarTriggerDeAuditoria(migrationBuilder, nova, "AtualizadoEm");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var (_, nova, _) in Tabelas)
                RecriarTriggerDeAuditoria(migrationBuilder, nova, "UpdatedAt");
            foreach (var (tabela, antiga, nova) in Restricoes)
                migrationBuilder.Sql($"""ALTER TABLE "{tabela}" RENAME CONSTRAINT "{nova}" TO "{antiga}";""");
            foreach (var (tabela, antigo, novo) in Indices)
                migrationBuilder.RenameIndex(name: novo, table: tabela, newName: antigo);
            foreach (var (antiga, nova, colunas) in Tabelas)
            {
                foreach (var (colunaAntiga, colunaNova) in colunas)
                    migrationBuilder.RenameColumn(name: colunaNova, table: nova, newName: colunaAntiga);
                migrationBuilder.RenameTable(name: nova, newName: antiga);
            }
        }

        // ADR 0027: o argumento do trigger é a coluna que, sozinha, não conta como alteração.
        private static void RecriarTriggerDeAuditoria(MigrationBuilder migrationBuilder, string tabela, string colunaIgnorada) =>
            migrationBuilder.Sql($"""
                DROP TRIGGER IF EXISTS audit_changes ON "{tabela}";
                CREATE TRIGGER audit_changes AFTER INSERT OR UPDATE OR DELETE ON "{tabela}"
                FOR EACH ROW EXECUTE FUNCTION audit.log_changes('{colunaIgnorada}');
                """);
    }
}
