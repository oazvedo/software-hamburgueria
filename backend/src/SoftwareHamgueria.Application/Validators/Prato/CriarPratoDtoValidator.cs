using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Prato;

namespace SoftwareHamgueria.Application.Validators.Prato;

public class CriarPratoDtoValidator : AbstractValidator<CriarPratoDto>
{
    public CriarPratoDtoValidator()
    {
        RuleFor(x => x.Nome).NomePrato();
        RuleFor(x => x.Descricao).DescricaoPrato();
        RuleFor(x => x.Preco).PrecoPrato();
        RuleFor(x => x.Categoria).CategoriaPrato();
    }
}
