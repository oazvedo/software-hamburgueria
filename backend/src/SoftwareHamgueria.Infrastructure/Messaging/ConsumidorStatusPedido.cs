using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.Infrastructure.Messaging;

public class ConsumidorStatusPedido : BackgroundService
{
    private readonly ILogger<ConsumidorStatusPedido> _logger;
    private readonly IConfiguration _configuration;
    private readonly IServiceScopeFactory _scopeFactory;
    private IConnection? _connection;
    private IChannel? _channel;
    private const string ExchangeName = "hamgueria.orders";
    private const string QueueName = "hamgueria.orders.status";

    public ConsumidorStatusPedido(ILogger<ConsumidorStatusPedido> logger, IConfiguration configuration, IServiceScopeFactory scopeFactory)
    {
        _logger = logger;
        _configuration = configuration;
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var factory = new ConnectionFactory
        {
            HostName = _configuration["RabbitMq:Host"] ?? "localhost",
            Port = int.Parse(_configuration["RabbitMq:Port"] ?? "5672"),
            UserName = _configuration["RabbitMq:Username"] ?? "guest",
            Password = _configuration["RabbitMq:Password"] ?? "guest"
        };

        _connection = await factory.CreateConnectionAsync(stoppingToken);
        _channel = await _connection.CreateChannelAsync(cancellationToken: stoppingToken);
        await _channel.ExchangeDeclareAsync(ExchangeName, ExchangeType.Topic, durable: true, cancellationToken: stoppingToken);
        await _channel.QueueDeclareAsync(QueueName, durable: true, exclusive: false, autoDelete: false, cancellationToken: stoppingToken);
        await _channel.QueueBindAsync(QueueName, ExchangeName, "order.status.#", cancellationToken: stoppingToken);

        var consumer = new AsyncEventingBasicConsumer(_channel);
        consumer.ReceivedAsync += async (_, ea) =>
        {
            try
            {
                var body = ea.Body.ToArray();
                var message = Encoding.UTF8.GetString(body);
                _logger.LogInformation("Received order status update: {Message}", message);

                var parts = message.Split(':');
                if (parts.Length == 2 && Guid.TryParse(parts[0], out var pedidoId) && TentarLerStatus(parts[1], out var status))
                {
                    using var scope = _scopeFactory.CreateScope();
                    var pedidoService = scope.ServiceProvider.GetRequiredService<IPedidoService>();
                    await pedidoService.AtualizarStatusAsync(pedidoId, status);
                }

                await _channel.BasicAckAsync(ea.DeliveryTag, false, stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing order status message");
                await _channel.BasicNackAsync(ea.DeliveryTag, false, requeue: false, stoppingToken);
            }
        };

        await _channel.BasicConsumeAsync(QueueName, autoAck: false, consumer, stoppingToken);
        _logger.LogInformation("ConsumidorStatusPedido started listening on queue '{Queue}'", QueueName);

        await Task.Delay(Timeout.Infinite, stoppingToken);
    }

    // A fila fica em inglês (ADR 0026): quem publica em `order.status.#` manda "<id>:Done".
    private static readonly Dictionary<string, StatusPedido> StatusDaFila = new()
    {
        ["Created"] = StatusPedido.Criado,
        ["Draft"] = StatusPedido.Rascunho,
        ["Cancelled"] = StatusPedido.Cancelado,
        ["Done"] = StatusPedido.Pronto,
    };

    /// <summary>Lê o status de uma mensagem da fila pelo nome em inglês (ou pelo número, como antes).</summary>
    public static bool TentarLerStatus(string valor, out StatusPedido status) =>
        StatusDaFila.TryGetValue(valor, out status)
        || (int.TryParse(valor, out _) && Enum.TryParse(valor, out status));

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        if (_channel is not null) await _channel.CloseAsync(cancellationToken);
        if (_connection is not null) await _connection.CloseAsync(cancellationToken);
        await base.StopAsync(cancellationToken);
    }
}
