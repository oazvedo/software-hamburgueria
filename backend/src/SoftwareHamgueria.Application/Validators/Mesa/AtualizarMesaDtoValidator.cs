using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Mesa;

namespace SoftwareHamgueria.Application.Validators.Mesa;

public class AtualizarMesaDtoValidator : AbstractValidator<AtualizarMesaDto>
{
    public AtualizarMesaDtoValidator()
    {
        RuleFor(x => x.Nome).RequiredTrimmed(Limits.NomeMesa,
            "Informe o nome da mesa.",
            $"O nome da mesa pode ter no máximo {Limits.NomeMesa} caracteres.");
    }
}
