using FluentValidation;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.Services;

public class PratoService(
    IPratoRepository repository,
    IValidator<CriarPratoDto> createValidator,
    IValidator<AtualizarPratoDto> updateValidator) : IPratoService
{
    public async Task<PratoRespostaDto> CriarAsync(CriarPratoDto dto)
    {
        await createValidator.ValidateAndThrowAsync(dto);
        var prato = new Prato(dto.Nome.Trim(), dto.Descricao, dto.Preco, dto.Categoria);
        await repository.AdicionarAsync(prato);
        return ToDto(prato);
    }

    public async Task<PratoRespostaDto> AtualizarAsync(Guid id, AtualizarPratoDto dto)
    {
        await updateValidator.ValidateAndThrowAsync(dto);
        var prato = await GetOrThrowAsync(id);
        prato.Atualizar(dto.Nome.Trim(), dto.Descricao, dto.Preco, dto.Categoria);
        await repository.AtualizarAsync(prato);
        return ToDto(prato);
    }

    public async Task<PratoRespostaDto?> ObterPorIdAsync(Guid id)
    {
        var prato = await repository.ObterPorIdAsync(id);
        return prato is null ? null : ToDto(prato);
    }

    public async Task<IEnumerable<PratoRespostaDto>> ListarAsync(bool onlyActive = false)
    {
        var pratos = await repository.ListarAsync(onlyActive);
        return pratos.Select(ToDto);
    }

    public async Task DesativarAsync(Guid id)
    {
        var prato = await GetOrThrowAsync(id);
        prato.Desativar();
        await repository.AtualizarAsync(prato);
    }

    public async Task AtivarAsync(Guid id)
    {
        var prato = await GetOrThrowAsync(id);
        prato.Ativar();
        await repository.AtualizarAsync(prato);
    }

    private async Task<Prato> GetOrThrowAsync(Guid id) =>
        await repository.ObterPorIdAsync(id) ?? throw new NotFoundException("Prato não encontrado.");

    private static PratoRespostaDto ToDto(Prato d) =>
        new(d.Id, d.Nome, d.Descricao, d.Preco, d.Categoria, d.Ativo, d.CriadoEm, d.AtualizadoEm);
}
