using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;

namespace SoftwareHamgueria.Application.Validators.Pedido;

public class FecharComandaDtoValidator : AbstractValidator<FecharComandaDto>
{
    public FecharComandaDtoValidator()
    {
        RuleFor(x => x.MesaId).MesaEscolhida();
        RuleFor(x => x.NomeCliente).NomeComanda();
    }
}
