using SoftwareHamgueria.Application.Pedidos;
using FluentValidation;
using NSubstitute;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.Exceptions;
using SoftwareHamgueria.Application.Messaging;
using SoftwareHamgueria.Application.Repositories;
using SoftwareHamgueria.Application.Services;
using SoftwareHamgueria.Application.Validators.Pedido;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Application;

public class PedidoServiceTests
{
    private readonly IPedidoRepository _pedidos = Substitute.For<IPedidoRepository>();
    private readonly IPratoRepository _pratos = Substitute.For<IPratoRepository>();
    private readonly IMesaRepository _mesas = Substitute.For<IMesaRepository>();
    private readonly IComandaRepository _comandas = Substitute.For<IComandaRepository>();
    private readonly IPublicadorEventosPedido _publisher = Substitute.For<IPublicadorEventosPedido>();
    private readonly PedidoService _sut;

    private readonly Mesa _mesa = new("Mesa 01");
    private readonly Prato _prato = new("Burger Monolito", "Resolve tudo sozinho.", 34.90m, Categoria.Hamburgueres);

    public PedidoServiceTests()
    {
        _sut = new PedidoService(_pedidos, _pratos, _mesas, _comandas, _publisher,
            new CriarPedidoDtoValidator(), new AtualizarPedidoDtoValidator(), new FecharComandaDtoValidator(),
            new ConsultaComandaValidator());
        _mesas.ObterPorIdAsync(_mesa.Id).Returns(_mesa);
        _pratos.ObterPorIdAsync(_prato.Id).Returns(_prato);

        // The service re-reads the order after saving; hand back what was added.
        Pedido? saved = null;
        _pedidos.AdicionarAsync(Arg.Do<Pedido>(o => saved = o)).Returns(Task.CompletedTask);
        _pedidos.ObterPorIdAsync(Arg.Any<Guid>()).Returns(_ => saved);
    }

    private CriarPedidoDto Request(string cliente = "Ana", Guid? pratoId = null, Guid? mesaId = null) =>
        new(mesaId ?? _mesa.Id, cliente, [new ItemPedidoDto(pratoId ?? _prato.Id, 1)]);

    private async Task AssertNothingSavedOrPublished()
    {
        await _pedidos.DidNotReceive().AdicionarAsync(Arg.Any<Pedido>());
        _publisher.DidNotReceive().Publish(Arg.Any<string>(), Arg.Any<string>());
    }

    [Fact(DisplayName = "001/CA-03: pedido válido é gravado como recebido e publica order.created depois de gravar")]
    public async Task CreateAsync_ValidRequest_StagesEventThenSaves()
    {
        var result = await _sut.CriarAsync(Request());

        Assert.Equal(StatusPedido.Criado, result.Status);
        Assert.Equal("Ana", result.NomeCliente);
        Assert.False(result.ComandaFechada);
        // Outbox (ADR 0031): the event is staged before the write that commits both.
        Received.InOrder(() =>
        {
            _publisher.Publish("order.created", result.Id.ToString());
            _pedidos.AdicionarAsync(Arg.Any<Pedido>());
        });
    }

    [Fact(DisplayName = "001/RN-06: o nome da comanda é gravado sem espaços nas pontas")]
    public async Task CreateAsync_CustomerNameWithSpaces_IsTrimmed()
    {
        var result = await _sut.CriarAsync(Request(cliente: "  Ana  "));

        Assert.Equal("Ana", result.NomeCliente);
    }

    [Theory(DisplayName = "001/CA-04: pedido sem nome de comanda é recusado")]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateAsync_WithoutCustomerName_IsRejected(string cliente)
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() => _sut.CriarAsync(Request(cliente)));

        Assert.Equal("CustomerName", Assert.Single(ex.Errors).PropertyName);

        await AssertNothingSavedOrPublished();
    }

    [Fact(DisplayName = "001/CA-05: pedido com prato inativo é recusado com o nome do prato")]
    public async Task CreateAsync_InactiveDish_IsRejected()
    {
        _prato.Desativar();

        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => _sut.CriarAsync(Request()));

        Assert.Equal("O prato Burger Monolito não está disponível.", ex.Message);
        await AssertNothingSavedOrPublished();
    }

    [Fact(DisplayName = "001/CA-05: pedido com prato inexistente é recusado")]
    public async Task CreateAsync_UnknownDish_IsRejected()
    {
        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _sut.CriarAsync(Request(pratoId: Guid.NewGuid())));

        Assert.Equal("O prato informado não existe.", ex.Message);

        await AssertNothingSavedOrPublished();
    }

    [Fact(DisplayName = "001/RN-03: pedido para mesa inexistente é recusado")]
    public async Task CreateAsync_UnknownTable_IsRejected()
    {
        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _sut.CriarAsync(Request(mesaId: Guid.NewGuid())));

        Assert.Equal("A mesa informada não existe.", ex.Message);

        await AssertNothingSavedOrPublished();
    }

    /// <summary>The comanda "Ana" with one order and one closure, as the service reports it.</summary>
    private async Task<PedidoRespostaDto> ComandaWith(Pedido pedido, FechamentoComanda fechamento)
    {
        _pedidos.ListarPorComandaAsync(_mesa.Id, "Ana").Returns([pedido]);
        _comandas.GetAsync(_mesa.Id, "Ana").Returns(fechamento);
        return Assert.Single(await _sut.ObterComandaAsync(_mesa.Id, "Ana"));
    }

    [Fact(DisplayName = "001/CA-08: pedido feito antes do fechamento pertence a uma comanda fechada")]
    public async Task GetComandaAsync_OrderBeforeClosure_IsClosed()
    {
        var pedido = new Pedido(_mesa.Id, "Ana");
        var fechamento = new FechamentoComanda(_mesa.Id, "Ana");

        Assert.True((await ComandaWith(pedido, fechamento)).ComandaFechada);
    }

    [Fact(DisplayName = "001/CA-08: pedido novo com o mesmo nome depois do fechamento abre comanda nova")]
    public async Task GetComandaAsync_OrderAfterClosure_IsOpen()
    {
        var fechamento = new FechamentoComanda(_mesa.Id, "Ana");
        // Entities stamp DateTime.UtcNow themselves, so wait for the next tick to get a later order.
        // Remove when time is injected (backlog: TimeProvider).
        SpinWait.SpinUntil(() => DateTime.UtcNow > fechamento.FechadoEm);
        var pedido = new Pedido(_mesa.Id, "Ana");

        Assert.False((await ComandaWith(pedido, fechamento)).ComandaFechada);
    }

    [Fact(DisplayName = "001/CA-08: fechar comanda sem nome é recusado")]
    public async Task CloseComandaAsync_WithoutCustomerName_IsRejected()
    {
        await Assert.ThrowsAsync<ValidationException>(() => _sut.FecharComandaAsync(new FecharComandaDto(_mesa.Id, " ")));

        await _comandas.DidNotReceive().RegistrarFechamentoAsync(Arg.Any<Guid>(), Arg.Any<string>());
    }

    [Fact(DisplayName = "003/CA-02: pedido sem itens é recusado antes de ler o banco, sem gravar nem publicar")]
    public async Task CreateAsync_WithoutItems_IsRejectedBeforeReading()
    {
        await Assert.ThrowsAsync<ValidationException>(() => _sut.CriarAsync(new CriarPedidoDto(_mesa.Id, "Ana", [])));

        await _mesas.DidNotReceive().ObterPorIdAsync(Arg.Any<Guid>());
        await AssertNothingSavedOrPublished();
    }

    [Fact(DisplayName = "003/CA-03: alterar pedido com quantidade 0 é recusado sem gravar")]
    public async Task UpdateAsync_QuantityZero_IsRejected()
    {
        await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.AtualizarAsync(Guid.NewGuid(), new AtualizarPedidoDto([new ItemPedidoDto(_prato.Id, 0)]), AtorPedido.Kitchen));

        await _pedidos.DidNotReceive().AtualizarAsync(Arg.Any<Pedido>());
        _publisher.DidNotReceive().Publish(Arg.Any<string>(), Arg.Any<string>());
    }

    [Fact(DisplayName = "003/CA-09: alterar pedido inexistente devolve não encontrado em português")]
    public async Task UpdateAsync_UnknownOrder_IsNotFound()
    {
        _pedidos.ObterPorIdAsync(Arg.Any<Guid>()).Returns((Pedido?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() =>
            _sut.AtualizarAsync(Guid.NewGuid(), new AtualizarPedidoDto([new ItemPedidoDto(_prato.Id, 1)]), AtorPedido.Kitchen));

        Assert.Equal("Pedido não encontrado.", ex.Message);
    }

    [Fact(DisplayName = "003/CA-05: consultar comanda sem nome é recusado")]
    public async Task GetComandaAsync_WithoutCustomer_IsRejected()
    {
        await Assert.ThrowsAsync<ValidationException>(() => _sut.ObterComandaAsync(_mesa.Id, " "));
    }

    [Fact(DisplayName = "003/CA-05: fechar comanda grava o nome sem espaços nas pontas")]
    public async Task CloseComandaAsync_TrimsName()
    {
        await _sut.FecharComandaAsync(new FecharComandaDto(_mesa.Id, "  Ana  "));

        await _comandas.Received().RegistrarFechamentoAsync(_mesa.Id, "Ana");
    }
}
