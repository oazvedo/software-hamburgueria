using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;

namespace SoftwareHamgueria.Application.Validators.Pedido;

public class ConsultaComandaValidator : AbstractValidator<ConsultaComanda>
{
    public ConsultaComandaValidator()
    {
        RuleFor(x => x.MesaId).MesaEscolhida();
        RuleFor(x => x.Cliente).NomeComanda();
    }
}
