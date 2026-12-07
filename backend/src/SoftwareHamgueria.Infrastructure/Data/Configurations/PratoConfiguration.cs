using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SoftwareHamgueria.Application.Validators;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data.Configurations;

public class PratoConfiguration : IEntityTypeConfiguration<Prato>
{
    public void Configure(EntityTypeBuilder<Prato> builder)
    {
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever(); // the domain generates ids (spec 024, same fix as ItemPedido in 005)
        builder.Property(d => d.Nome).IsRequired().HasMaxLength(Limits.NomePrato);
        builder.Property(d => d.Descricao).HasMaxLength(Limits.DescricaoPrato);
        // Money (spec 016): exact decimal, 2 places; never double.
        builder.Property(d => d.Preco).IsRequired().HasPrecision(10, 2);
        builder.Property(d => d.Categoria).IsRequired();
        builder.Property(d => d.Ativo).HasDefaultValue(true);

        // Nomes antigos na base até a migration de renomeação (spec 027, T08).
        builder.ToTable("Dishes");
        builder.Property(d => d.Nome).HasColumnName("Name");
        builder.Property(d => d.Descricao).HasColumnName("Description");
        builder.Property(d => d.Preco).HasColumnName("Price");
        builder.Property(d => d.Categoria).HasColumnName("Category");
        builder.Property(d => d.Ativo).HasColumnName("IsActive");
        builder.Property(d => d.CriadoEm).HasColumnName("CreatedAt");
        builder.Property(d => d.AtualizadoEm).HasColumnName("UpdatedAt");
    }
}
