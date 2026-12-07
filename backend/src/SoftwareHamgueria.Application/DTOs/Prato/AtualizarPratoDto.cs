using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Prato;

public record AtualizarPratoDto(string Nome, string Descricao, decimal Preco, Categoria Categoria);
