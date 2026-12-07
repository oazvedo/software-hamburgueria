using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Domain;

public class PedidoTests
{
    private static readonly Guid MesaId = Guid.NewGuid();
    private static readonly Guid PratoId = Guid.NewGuid();

    [Fact(DisplayName = "001/RN-05: pedido novo nasce como recebido (Created)")]
    public void Constructor_NewOrder_StartsAsCreated()
    {
        var pedido = new Pedido(MesaId, "Ana");

        Assert.Equal(StatusPedido.Criado, pedido.Status);
        Assert.Empty(pedido.Itens);
    }

    [Fact(DisplayName = "001/RN-04: o mesmo prato pedido duas vezes vira um item com as quantidades somadas")]
    public void AddItem_SameDishTwice_MergesQuantities()
    {
        var pedido = new Pedido(MesaId, "Ana");

        pedido.AdicionarItem(PratoId, 1);
        pedido.AdicionarItem(PratoId, 2);

        var item = Assert.Single(pedido.Itens);
        Assert.Equal(3, item.Quantidade);
    }

    [Fact(DisplayName = "001/RN-04: observação nova substitui a anterior; observação vazia mantém a anterior")]
    public void AddItem_SameDishWithNotes_KeepsLatestNonEmptyNote()
    {
        var pedido = new Pedido(MesaId, "Ana");

        pedido.AdicionarItem(PratoId, 1, "sem cebola");
        pedido.AdicionarItem(PratoId, 1);
        Assert.Equal("sem cebola", Assert.Single(pedido.Itens).Observacao);

        pedido.AdicionarItem(PratoId, 1, "bem passado");
        Assert.Equal("bem passado", Assert.Single(pedido.Itens).Observacao);
    }

    [Fact(DisplayName = "001/RN-04: pratos diferentes viram itens separados")]
    public void AddItem_DifferentDishes_CreatesSeparateItems()
    {
        var pedido = new Pedido(MesaId, "Ana");

        pedido.AdicionarItem(PratoId, 1);
        pedido.AdicionarItem(Guid.NewGuid(), 1);

        Assert.Equal(2, pedido.Itens.Count);
    }

    [Fact(DisplayName = "001/RN-05: cancelar muda o status para cancelado")]
    public void Cancel_CreatedOrder_BecomesCancelled()
    {
        var pedido = new Pedido(MesaId, "Ana");

        pedido.Cancelar();

        Assert.Equal(StatusPedido.Cancelado, pedido.Status);
    }
}
