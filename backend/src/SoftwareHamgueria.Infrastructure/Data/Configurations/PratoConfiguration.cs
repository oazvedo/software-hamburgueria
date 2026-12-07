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
    }
}
