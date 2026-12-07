using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Prato;

public record PratoRespostaDto(
    Guid Id,
    string Nome,
    string Descricao,
    decimal Preco,
    Categoria Categoria,
    bool Ativo,
    DateTime CriadoEm,
    DateTime AtualizadoEm);
