using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SoftwareHamgueria.Application.Validators;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data.Configurations;

public class ItemPedidoConfiguration : IEntityTypeConfiguration<ItemPedido>
{
    public void Configure(EntityTypeBuilder<ItemPedido> builder)
    {
        builder.HasKey(i => i.Id);
        // The domain generates the key (ItemPedido ctor). Without this, EF takes a new item added to a tracked order
        // for an existing row and updates instead of inserting (PUT /api/order failed with 0 rows affected).
        builder.Property(i => i.Id).ValueGeneratedNever();
        builder.Property(i => i.Quantidade).IsRequired();
        builder.Property(i => i.Observacao).HasMaxLength(Limits.ObservacaoItem);
        builder.HasOne(i => i.Prato).WithMany().HasForeignKey(i => i.PratoId).OnDelete(DeleteBehavior.Restrict);

        // Nomes antigos na base até a migration de renomeação (spec 027, T08).
        builder.ToTable("OrderItems");
        builder.Property(i => i.PedidoId).HasColumnName("OrderId");
        builder.Property(i => i.PratoId).HasColumnName("DishId");
        builder.Property(i => i.Quantidade).HasColumnName("Quantity");
        builder.Property(i => i.Observacao).HasColumnName("Notes");
    }
}
