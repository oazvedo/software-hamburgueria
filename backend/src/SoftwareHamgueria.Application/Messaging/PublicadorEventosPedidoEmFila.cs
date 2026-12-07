namespace SoftwareHamgueria.Application.Messaging;

/// <summary>Only queues the event; a background sender delivers it, so a broker outage never fails the request (ADR 0025).</summary>
public sealed class PublicadorEventosPedidoEmFila(EventosPedidoPendentes pending) : IPublicadorEventosPedido
{
    public void Publish(string routingKey, string message) => pending.Enqueue(new EventoPedidoPendente(routingKey, message));
}
