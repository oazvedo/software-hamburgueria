using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Application.Services.Interfaces;

namespace SoftwareHamgueria.API.Controllers;

[ApiController]
// Rota fixa: o nome da classe não muda o endereço. Fica em inglês até a fase 3 da spec 027.
[Route("api/Table")]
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

    [HttpPatch("{id:guid}/disable")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Desativar(Guid id)
    {
        await mesaService.DesativarAsync(id);
        return NoContent();
    }
}
