namespace SoftwareHamgueria.Domain.Entities;

public class Pedido
{
    public Guid Id { get; private set; }
    public Guid MesaId { get; private set; }
    public Mesa Mesa { get; private set; } = null!;
    // Free-text tab owner; lets a table split its orders into separate comandas.
    public string NomeCliente { get; private set; } = string.Empty;
    public List<ItemPedido> Itens { get; private set; } = new();
    public DateTime CriadoEm { get; private set; }
    public DateTime AtualizadoEm { get; private set; }
    public StatusPedido Status { get; private set; }

    protected Pedido() { }

    public Pedido(Guid mesaId, string nomeCliente)
    {
        Id = Guid.NewGuid();
        MesaId = mesaId;
        NomeCliente = nomeCliente;
        Status = StatusPedido.Criado;
        CriadoEm = DateTime.UtcNow;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void AdicionarItem(Guid pratoId, int quantidade, string observacao = "")
    {
        var existing = Itens.FirstOrDefault(i => i.PratoId == pratoId);
        if (existing is not null)
        {
            Itens.Remove(existing);
            var observacaoFinal = string.IsNullOrWhiteSpace(observacao) ? existing.Observacao : observacao;
            Itens.Add(new ItemPedido(Id, pratoId, existing.Quantidade + quantidade, observacaoFinal));
        }
        else
        {
            Itens.Add(new ItemPedido(Id, pratoId, quantidade, observacao));
        }
        AtualizadoEm = DateTime.UtcNow;
    }

    public void AtualizarStatus(StatusPedido status)
    {
        Status = status;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Cancelar()
    {
        Status = StatusPedido.Cancelado;
        AtualizadoEm = DateTime.UtcNow;
    }
}
