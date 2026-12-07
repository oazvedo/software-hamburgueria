namespace SoftwareHamgueria.Application.DTOs.Mesa;

public record MesaRespostaDto(Guid Id, string Nome, bool Ativo, DateTime CriadoEm, DateTime AtualizadoEm);
