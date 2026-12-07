namespace SoftwareHamgueria.Domain.Entities;

public class Prato
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public string Descricao { get; private set; } = string.Empty;
    public DateTime CriadoEm { get; private set; }
    public DateTime AtualizadoEm { get; private set; }
    public decimal Preco { get; private set; }
    public Categoria Categoria { get; private set; }
    public bool Ativo { get; private set; }

    protected Prato() { }

    public Prato(string nome, string descricao, decimal preco, Categoria categoria)
    {
        Id = Guid.NewGuid();
        Nome = nome;
        Descricao = descricao;
        Preco = preco;
        Categoria = categoria;
        Ativo = true;
        CriadoEm = DateTime.UtcNow;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Atualizar(string nome, string descricao, decimal preco, Categoria categoria)
    {
        Nome = nome;
        Descricao = descricao;
        Preco = preco;
        Categoria = categoria;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Desativar() => Ativo = false;
    public void Ativar() => Ativo = true;
}
