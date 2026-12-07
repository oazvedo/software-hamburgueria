namespace SoftwareHamgueria.Application.Validators;

/// <summary>Input limits shared by the validators and the EF configurations, so both always agree (ADR 0021).</summary>
public static class Limits
{
    public const int NomeCliente = 60;
    public const int ObservacaoItem = 200;
    public const int QuantidadeItemMin = 1;
    public const int QuantidadeItemMax = 20;
    public const int NomePrato = 200;
    public const int DescricaoPrato = 1000;
    public const int NomeMesa = 100;
}
