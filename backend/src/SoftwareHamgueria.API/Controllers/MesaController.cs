using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Application.Services.Interfaces;

namespace SoftwareHamgueria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MesaController(IMesaService mesaService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar() => Ok(await mesaService.ListarAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> ObterPorId(Guid id)
    {
        var mesa = await mesaService.ObterPorIdAsync(id);
        return mesa is null ? NotFound() : Ok(mesa);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Criar([FromBody] CriarMesaDto dto)
    {
        var mesa = await mesaService.CriarAsync(dto);
        return CreatedAtAction(nameof(ObterPorId), new { id = mesa.Id }, mesa);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] AtualizarMesaDto dto) =>
        Ok(await mesaService.AtualizarAsync(id, dto));

    [HttpPatch("{id:guid}/desativar")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Desativar(Guid id)
    {
        await mesaService.DesativarAsync(id);
        return NoContent();
    }
}
