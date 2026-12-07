namespace SoftwareHamgueria.Domain.Entities;

public class Mesa
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public DateTime CriadoEm { get; private set; }
    public DateTime AtualizadoEm { get; private set; }
    public bool Ativo { get; private set; }

    protected Mesa() { }

    public Mesa(string nomeMesa)
    {
        Id = Guid.NewGuid();
        Nome = nomeMesa;
        Ativo = true;
        CriadoEm = DateTime.UtcNow;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Atualizar(string nomeMesa)
    {
        Nome = nomeMesa;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Desativar() => Ativo = false;
    public void Ativar() => Ativo = true;
}
