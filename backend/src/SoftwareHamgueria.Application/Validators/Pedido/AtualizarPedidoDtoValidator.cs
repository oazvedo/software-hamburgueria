using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;

namespace SoftwareHamgueria.Application.Validators.Pedido;

public class AtualizarPedidoDtoValidator : AbstractValidator<AtualizarPedidoDto>
{
    public AtualizarPedidoDtoValidator()
    {
        RuleFor(x => x.Itens).Custom(ItensPedidoRules.Validate);
    }
}
