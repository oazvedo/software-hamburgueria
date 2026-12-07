namespace SoftwareHamgueria.Application.Messaging;

public interface IPublicadorEventosPedido
{
    void Publish(string routingKey, string message);
}
