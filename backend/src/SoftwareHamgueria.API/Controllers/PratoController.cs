using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.Services.Interfaces;

namespace SoftwareHamgueria.API.Controllers;

[ApiController]
// Rota fixa: o nome da classe não muda o endereço. Fica em inglês até a fase 3 da spec 027.
[Route("api/Dish")]
public class PratoController(IPratoService pratoService) : ControllerBase
{
    [HttpGet]
    /// <param name="active">true = only the dishes the kitchen can make (the public menu, spec 024).</param>
    public async Task<IActionResult> Listar([FromQuery(Name = "active")] bool ativos = false) => Ok(await pratoService.ListarAsync(ativos));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> ObterPorId(Guid id)
    {
        var prato = await pratoService.ObterPorIdAsync(id);
        return prato is null ? NotFound() : Ok(prato);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Criar([FromBody] CriarPratoDto dto)
    {
        var prato = await pratoService.CriarAsync(dto);
        return CreatedAtAction(nameof(ObterPorId), new { id = prato.Id }, prato);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] AtualizarPratoDto dto) =>
        Ok(await pratoService.AtualizarAsync(id, dto));

    [HttpPatch("{id:guid}/disable")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Desativar(Guid id)
    {
        await pratoService.DesativarAsync(id);
        return NoContent();
    }

    [HttpPatch("{id:guid}/enable")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Ativar(Guid id)
    {
        await pratoService.AtivarAsync(id);
        return NoContent();
    }
}
