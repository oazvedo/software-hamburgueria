using SoftwareHamgueria.Application.Pedidos;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Services.Interfaces;

public interface IPedidoService
{
    Task<PedidoRespostaDto> CriarAsync(CriarPedidoDto dto);
    Task<PedidoRespostaDto> AtualizarAsync(Guid id, AtualizarPedidoDto dto, AtorPedido actor);
    Task<PedidoRespostaDto?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<PedidoRespostaDto>> ListarAsync();
    Task<IEnumerable<PedidoRespostaDto>> ObterComandaAsync(Guid mesaId, string nomeCliente);
    Task<IEnumerable<PedidoRespostaDto>> ListarPedidosDaMesaAsync(Guid mesaId);
    Task<IReadOnlyList<ComandaEsquecidaDto>> ListarComandasEsquecidasAsync(int horas);
    Task CancelarAsync(Guid id, AtorPedido actor);
    Task AtualizarStatusAsync(Guid id, StatusPedido status);
    Task FecharComandaAsync(FecharComandaDto dto);
}
