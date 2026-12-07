using SoftwareHamgueria.Domain.Entities;
using SoftwareHamgueria.Infrastructure.Messaging;

namespace SoftwareHamgueria.FunctionalTests;

/// <summary>A fila continua em inglês (ADR 0026): o consumidor lê os nomes de antes.</summary>
public class ConsumidorStatusPedidoTests
{
    [Theory(DisplayName = "007/CA-09: status vindo da fila em inglês continua sendo entendido")]
    [InlineData("Created", StatusPedido.Criado)]
    [InlineData("Draft", StatusPedido.Rascunho)]
    [InlineData("Cancelled", StatusPedido.Cancelado)]
    [InlineData("Done", StatusPedido.Pronto)]
    [InlineData("3", StatusPedido.Pronto)]
    public void TentarLerStatus_NomeDaFila_Converte(string valor, StatusPedido esperado)
    {
        Assert.True(ConsumidorStatusPedido.TentarLerStatus(valor, out var status));
        Assert.Equal(esperado, status);
    }

    [Theory(DisplayName = "007/CA-09: status desconhecido na fila é ignorado")]
    [InlineData("Servido")]
    [InlineData("done")]
    [InlineData("")]
    public void TentarLerStatus_Desconhecido_Recusa(string valor) =>
        Assert.False(ConsumidorStatusPedido.TentarLerStatus(valor, out _));
}
