using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.API.Controllers;

[ApiController]
// Rota fixa: o nome da classe não muda o endereço. Fica em inglês até a fase 3 da spec 007.
[Route("api/order")]
public class PedidoController(IPedidoService pedidoService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Listar() => Ok(await pedidoService.ListarAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> ObterPorId(Guid id)
    {
        var pedido = await pedidoService.ObterPorIdAsync(id);
        return pedido is null ? NotFound() : Ok(pedido);
    }

    // Public: a customer follows their own tab (all orders for table + name).
    [HttpGet("comanda")]
    public async Task<IActionResult> ObterComanda(
        [FromQuery(Name = "tableId")] Guid mesaId, [FromQuery(Name = "customer")] string cliente) =>
        Ok(await pedidoService.ObterComandaAsync(mesaId, cliente));

    // Public: everyone at a table sees all comandas/orders of that table.
    [HttpGet("table/{mesaId:guid}")]
    public async Task<IActionResult> ListarPedidosDaMesa(Guid mesaId) =>
        Ok(await pedidoService.ListarPedidosDaMesaAsync(mesaId));

    // Public: close (settle) a comanda so it leaves the active tabs and the table
    // can take new customers. Reusing the same name later opens a fresh comanda.
    [HttpPost("comanda/close")]
    public async Task<IActionResult> FecharComanda([FromBody] FecharComandaDto dto)
    {
        await pedidoService.FecharComandaAsync(dto);
        return NoContent();
    }

    [HttpPost]
    public async Task<IActionResult> Criar([FromBody] CriarPedidoDto dto)
    {
        var pedido = await pedidoService.CriarAsync(dto);
        return CreatedAtAction(nameof(ObterPorId), new { id = pedido.Id }, pedido);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] AtualizarPedidoDto dto) =>
        Ok(await pedidoService.AtualizarAsync(id, dto));

    [HttpPatch("{id:guid}/cancel")]
    public async Task<IActionResult> Cancelar(Guid id)
    {
        await pedidoService.CancelarAsync(id);
        return NoContent();
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtualizarStatus(Guid id, [FromBody] StatusPedido status)
    {
        await pedidoService.AtualizarStatusAsync(id, status);
        return NoContent();
    }
}
