using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SoftwareHamgueria.Application.Validators;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data.Configurations;

public class FechamentoComandaConfiguration : IEntityTypeConfiguration<FechamentoComanda>
{
    public void Configure(EntityTypeBuilder<FechamentoComanda> builder)
    {
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever(); // the domain generates ids (spec 024, same fix as ItemPedido in 005)
        builder.Property(c => c.NomeCliente).IsRequired().HasMaxLength(Limits.NomeCliente);
        builder.HasIndex(c => new { c.MesaId, c.NomeCliente }).IsUnique();
    }
}
