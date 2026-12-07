using Microsoft.EntityFrameworkCore;
using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Data.Configurations;

namespace SoftwareHamgueria.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Prato> Pratos => Set<Prato>();
    public DbSet<Mesa> Mesas => Set<Mesa>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<ItemPedido> ItensPedido => Set<ItemPedido>();
    public DbSet<FechamentoComanda> FechamentosComanda => Set<FechamentoComanda>();
    public DbSet<AuditEntry> AuditLog => Set<AuditEntry>();
    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfiguration(new PratoConfiguration());
        modelBuilder.ApplyConfiguration(new MesaConfiguration());
        modelBuilder.ApplyConfiguration(new PedidoConfiguration());
        modelBuilder.ApplyConfiguration(new ItemPedidoConfiguration());
        modelBuilder.ApplyConfiguration(new FechamentoComandaConfiguration());
        modelBuilder.ApplyConfiguration(new AuditEntryConfiguration());
        modelBuilder.ApplyConfiguration(new OutboxMessageConfiguration());
    }
}
