using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Pedido;

namespace SoftwareHamgueria.Application.Validators.Pedido;

public class CriarPedidoDtoValidator : AbstractValidator<CriarPedidoDto>
{
    public CriarPedidoDtoValidator()
    {
        RuleFor(x => x.MesaId).MesaEscolhida();
        RuleFor(x => x.NomeCliente).NomeComanda();
        RuleFor(x => x.Itens).Custom(ItensPedidoRules.Validate);
    }
}
