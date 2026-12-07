using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SoftwareHamgueria.Application.Validators;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data.Configurations;

public class PedidoConfiguration : IEntityTypeConfiguration<Pedido>
{
    public void Configure(EntityTypeBuilder<Pedido> builder)
    {
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Status).IsRequired();
        builder.Property(o => o.NomeCliente).IsRequired().HasMaxLength(Limits.NomeCliente);
        builder.HasOne(o => o.Mesa).WithMany().HasForeignKey(o => o.MesaId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(o => o.Itens).WithOne().HasForeignKey(i => i.PedidoId).OnDelete(DeleteBehavior.Cascade);

        // Nomes antigos na base até a migration de renomeação (spec 007, T08).
        builder.ToTable("Orders");
        builder.Property(o => o.MesaId).HasColumnName("TableId");
        builder.Property(o => o.NomeCliente).HasColumnName("CustomerName");
        builder.Property(o => o.CriadoEm).HasColumnName("CreatedAt");
        builder.Property(o => o.AtualizadoEm).HasColumnName("UpdatedAt");
    }
}
