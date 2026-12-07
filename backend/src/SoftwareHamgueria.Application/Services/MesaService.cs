using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Services;

public class MesaService(
    IMesaRepository repository,
    IValidator<CriarMesaDto> createValidator,
    IValidator<AtualizarMesaDto> updateValidator) : IMesaService
{
    public async Task<MesaRespostaDto> CriarAsync(CriarMesaDto dto)
    {
        await createValidator.ValidateAndThrowAsync(dto);
        var mesa = new Mesa(dto.Nome.Trim());
        await repository.AdicionarAsync(mesa);
        return ToDto(mesa);
    }

    public async Task<MesaRespostaDto> AtualizarAsync(Guid id, AtualizarMesaDto dto)
    {
        await updateValidator.ValidateAndThrowAsync(dto);
        var mesa = await GetOrThrowAsync(id);
        mesa.Atualizar(dto.Nome.Trim());
        await repository.AtualizarAsync(mesa);
        return ToDto(mesa);
    }

    public async Task<MesaRespostaDto?> ObterPorIdAsync(Guid id)
    {
        var mesa = await repository.ObterPorIdAsync(id);
        return mesa is null ? null : ToDto(mesa);
    }

    public async Task<IEnumerable<MesaRespostaDto>> ListarAsync()
    {
        var mesas = await repository.ListarAsync();
        return mesas.Select(ToDto);
    }

    public async Task DesativarAsync(Guid id)
    {
        var mesa = await GetOrThrowAsync(id);
        mesa.Desativar();
        await repository.AtualizarAsync(mesa);
    }

    private async Task<Mesa> GetOrThrowAsync(Guid id) =>
        await repository.ObterPorIdAsync(id) ?? throw new NotFoundException("Mesa não encontrada.");

    private static MesaRespostaDto ToDto(Mesa t) =>
        new(t.Id, t.Nome, t.Ativo, t.CriadoEm, t.AtualizadoEm);
}
