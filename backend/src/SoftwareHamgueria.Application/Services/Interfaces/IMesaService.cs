using SoftwareHamgueria.Application.DTOs.Mesa;

namespace SoftwareHamgueria.Application.Services.Interfaces;

public interface IMesaService
{
    Task<MesaRespostaDto> CriarAsync(CriarMesaDto dto);
    Task<MesaRespostaDto> AtualizarAsync(Guid id, AtualizarMesaDto dto);
    Task<MesaRespostaDto?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<MesaRespostaDto>> ListarAsync();
    Task DesativarAsync(Guid id);
}
