using Microsoft.Extensions.Logging.Abstractions;
using SoftwareHamgueria.Application.Messaging;

namespace SoftwareHamgueria.UnitTests.Application.Messaging;

public class PublicadorEventosPedidoEmFilaTests
{
    [Fact(DisplayName = "005/CA-03: publicar só enfileira, sem depender da fila de mensagens")]
    public void Publish_OnlyQueues()
    {
        var pending = new EventosPedidoPendentes(NullLogger<EventosPedidoPendentes>.Instance);
        var sut = new PublicadorEventosPedidoEmFila(pending);

        sut.Publish("order.created", "pedido-1");

        Assert.True(pending.TryPeek(out var head));
        Assert.Equal(new EventoPedidoPendente("order.created", "pedido-1"), head);
    }
}
