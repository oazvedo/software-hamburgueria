namespace SoftwareHamgueria.Domain.Entities;

public class ItemPedido
{
    public Guid Id { get; private set; }
    public Guid PedidoId { get; private set; }
    public Guid PratoId { get; private set; }
    public int Quantidade { get; private set; }
    // Per-item note for the kitchen (e.g. "sem cebola").
    public string Observacao { get; private set; } = string.Empty;
    public Prato Prato { get; private set; } = null!;

    protected ItemPedido() { }

    public ItemPedido(Guid pedidoId, Guid pratoId, int quantidade, string observacao = "")
    {
        Id = Guid.NewGuid();
        PedidoId = pedidoId;
        PratoId = pratoId;
        Quantidade = quantidade;
        Observacao = observacao;
    }
}
