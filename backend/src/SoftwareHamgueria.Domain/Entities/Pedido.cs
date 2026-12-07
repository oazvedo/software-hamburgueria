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
    /// <summary>SHA-256 of the owner token handed to whoever created the order (ADR 0030). Null on older orders.</summary>
    public string? HashTokenDono { get; private set; }

    /// <summary>
    /// Allowed status moves (spec 012). Served and cancelled are final; editing items sends the order back to Draft.
    /// </summary>
    private static readonly Dictionary<StatusPedido, StatusPedido[]> Transicoes = new()
    {
        [StatusPedido.Criado] = [StatusPedido.Rascunho, StatusPedido.Pronto, StatusPedido.Cancelado],
        [StatusPedido.Rascunho] = [StatusPedido.Rascunho, StatusPedido.Criado, StatusPedido.Pronto, StatusPedido.Cancelado],
        [StatusPedido.Pronto] = [],
        [StatusPedido.Cancelado] = [],
    };

    public bool PodeIrPara(StatusPedido next) => Transicoes.TryGetValue(Status, out var allowed) && allowed.Contains(next);

    public bool Finalizado => Status is StatusPedido.Pronto or StatusPedido.Cancelado;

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

    public void DefinirHashTokenDono(string hash) => HashTokenDono = hash;

    public void AtualizarStatus(StatusPedido status)
    {
        if (!PodeIrPara(status)) throw new InvalidOperationException($"Order {Id}: {Status} cannot move to {status}.");
        Status = status;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Cancelar()
    {
        if (!PodeIrPara(StatusPedido.Cancelado)) throw new InvalidOperationException($"Order {Id}: {Status} cannot be cancelled.");
        Status = StatusPedido.Cancelado;
        AtualizadoEm = DateTime.UtcNow;
    }
}
