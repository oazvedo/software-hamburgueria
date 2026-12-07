namespace SoftwareHamgueria.Domain.Entities;

// Records the last time a comanda (table + customer name) was closed. A comanda
// is considered OPEN again if it has orders created after this timestamp, which
// lets the same name be reused as a fresh tab later.
public class FechamentoComanda
{
    public Guid Id { get; private set; }
    public Guid MesaId { get; private set; }
    public string NomeCliente { get; private set; } = string.Empty;
    public DateTime FechadoEm { get; private set; }

    protected FechamentoComanda() { }

    public FechamentoComanda(Guid mesaId, string nomeCliente)
    {
        Id = Guid.NewGuid();
        MesaId = mesaId;
        NomeCliente = nomeCliente;
        FechadoEm = DateTime.UtcNow;
    }

    public void RenovarFechamento() => FechadoEm = DateTime.UtcNow;
}
