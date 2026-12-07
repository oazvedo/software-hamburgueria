using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Application.DTOs.Prato;

public record CriarPratoDto(string Nome, string Descricao, decimal Preco, Categoria Categoria);
