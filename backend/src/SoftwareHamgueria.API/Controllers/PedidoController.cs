using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Pedidos;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.API.Controllers;

[ApiController]
// Rota fixa: o nome da classe não muda o endereço. Fica em inglês até a fase 3 da spec 027.
[Route("api/Order")]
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

    /// <summary>Open comandas idle for <paramref name="horas"/> hours (1 to 72, default 6): kitchen only (spec 025).</summary>
    [HttpGet("comandas/idle")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ComandasEsquecidas([FromQuery(Name = "hours")] int horas = 6) =>
        Ok(await pedidoService.ListarComandasEsquecidasAsync(horas));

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

    /// <summary>Header with the owner token returned when the order was created (ADR 0030).</summary>
    public const string CabecalhoTokenDono = "X-Order-Token";

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] AtualizarPedidoDto dto) =>
        Ok(await pedidoService.AtualizarAsync(id, dto, Actor()));

    [HttpPatch("{id:guid}/cancel")]
    public async Task<IActionResult> Cancelar(Guid id)
    {
        await pedidoService.CancelarAsync(id, Actor());
        return NoContent();
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtualizarStatus(Guid id, [FromBody] StatusPedido status)
    {
        await pedidoService.AtualizarStatusAsync(id, status);
        return NoContent();
    }

    private AtorPedido Actor() => User.IsInRole("Admin")
        ? AtorPedido.Kitchen
        : AtorPedido.Cliente(Request.Headers[CabecalhoTokenDono].ToString());
}
