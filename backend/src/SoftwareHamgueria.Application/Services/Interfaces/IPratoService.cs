using SoftwareHamgueria.Application.DTOs.Prato;

namespace SoftwareHamgueria.Application.Services.Interfaces;

public interface IPratoService
{
    Task<PratoRespostaDto> CriarAsync(CriarPratoDto dto);
    Task<PratoRespostaDto> AtualizarAsync(Guid id, AtualizarPratoDto dto);
    Task<PratoRespostaDto?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<PratoRespostaDto>> ListarAsync();
    Task DesativarAsync(Guid id);
    Task AtivarAsync(Guid id);
}
