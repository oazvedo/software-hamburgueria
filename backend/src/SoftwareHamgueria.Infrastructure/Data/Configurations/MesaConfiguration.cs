using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SoftwareHamgueria.Application.Validators;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Data.Configurations;

public class MesaConfiguration : IEntityTypeConfiguration<Mesa>
{
    public void Configure(EntityTypeBuilder<Mesa> builder)
    {
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Nome).IsRequired().HasMaxLength(Limits.NomeMesa);
        builder.Property(t => t.Ativo).HasDefaultValue(true);

        // Nomes antigos na base até a migration de renomeação (spec 007, T08).
        builder.ToTable("Tables");
        builder.Property(t => t.Nome).HasColumnName("TableName");
        builder.Property(t => t.Ativo).HasColumnName("IsActive");
        builder.Property(t => t.CriadoEm).HasColumnName("CreatedAt");
        builder.Property(t => t.AtualizadoEm).HasColumnName("UpdatedAt");
    }
}
