using FluentValidation;
using NSubstitute;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services;
using SoftwareHamgueria.Application.Validators.Prato;
using SoftwareHamgueria.Application.Validators.Mesa;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Application;

public class PratoMesaServiceTests
{
    private readonly IPratoRepository _pratos = Substitute.For<IPratoRepository>();
    private readonly IMesaRepository _mesas = Substitute.For<IMesaRepository>();
    private readonly PratoService _pratoService;
    private readonly MesaService _mesaService;

    public PratoMesaServiceTests()
    {
        _pratoService = new PratoService(_pratos, new CriarPratoDtoValidator(), new AtualizarPratoDtoValidator());
        _mesaService = new MesaService(_mesas, new CriarMesaDtoValidator(), new AtualizarMesaDtoValidator());
    }

    [Fact(DisplayName = "003/CA-07: prato inválido é recusado e o cardápio não muda")]
    public async Task CreateDish_Invalid_IsNotSaved()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            _pratoService.CriarAsync(new CriarPratoDto("", "x", -1, Categoria.Bebidas)));

        Assert.Equal(2, ex.Errors.Count());
        await _pratos.DidNotReceive().AdicionarAsync(Arg.Any<Prato>());
    }

    [Fact(DisplayName = "003/CA-07: alterar prato com preço zero é recusado sem gravar")]
    public async Task UpdateDish_Invalid_IsNotSaved()
    {
        await Assert.ThrowsAsync<ValidationException>(() =>
            _pratoService.AtualizarAsync(Guid.NewGuid(), new AtualizarPratoDto("Burger", "x", 0, Categoria.Bebidas)));

        await _pratos.DidNotReceive().AtualizarAsync(Arg.Any<Prato>());
    }

    [Fact(DisplayName = "003/CA-07: prato válido é gravado com o nome aparado")]
    public async Task CreateDish_Valid_IsSavedTrimmed()
    {
        var result = await _pratoService.CriarAsync(new CriarPratoDto("  Burger  ", "x", 10, Categoria.Hamburgueres));

        Assert.Equal("Burger", result.Nome);
        await _pratos.Received().AdicionarAsync(Arg.Is<Prato>(d => d.Nome == "Burger"));
    }

    [Fact(DisplayName = "003/CA-09: desativar prato inexistente devolve não encontrado em português")]
    public async Task DisableDish_Unknown_IsNotFound()
    {
        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _pratoService.DesativarAsync(Guid.NewGuid()));

        Assert.Equal("Prato não encontrado.", ex.Message);
    }

    [Fact(DisplayName = "003/CA-08: mesa inválida é recusada e as mesas não mudam")]
    public async Task CreateTable_Invalid_IsNotSaved()
    {
        await Assert.ThrowsAsync<ValidationException>(() => _mesaService.CriarAsync(new CriarMesaDto(" ")));

        await _mesas.DidNotReceive().AdicionarAsync(Arg.Any<Mesa>());
    }

    [Fact(DisplayName = "003/CA-08: mesa válida é gravada com o nome aparado")]
    public async Task CreateTable_Valid_IsSavedTrimmed()
    {
        var result = await _mesaService.CriarAsync(new CriarMesaDto("  Mesa 9  "));

        Assert.Equal("Mesa 9", result.Nome);
    }

    [Fact(DisplayName = "003/CA-08: alterar mesa inexistente devolve não encontrado em português")]
    public async Task UpdateTable_Unknown_IsNotFound()
    {
        var ex = await Assert.ThrowsAsync<NotFoundException>(() =>
            _mesaService.AtualizarAsync(Guid.NewGuid(), new AtualizarMesaDto("Mesa 9")));

        Assert.Equal("Mesa não encontrada.", ex.Message);
    }
}
