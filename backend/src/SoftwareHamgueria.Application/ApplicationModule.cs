using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SoftwareHamgueria.Application.Messaging;
using SoftwareHamgueria.Application.Services;
using SoftwareHamgueria.Application.Services.Interfaces;
using SoftwareHamgueria.Application.Validators.Pedido;

namespace SoftwareHamgueria.Application;

public static class ApplicationModule
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddScoped<IPratoService, PratoService>();
        services.AddScoped<IPedidoService, PedidoService>();
        services.AddScoped<IMesaService, MesaService>();
        services.AddScoped<IAuthService, AuthService>();
        // Events are queued here and sent by the Infrastructure in the background (ADR 0025).
        services.AddSingleton(sp => new EventosPedidoPendentes(sp.GetRequiredService<ILogger<EventosPedidoPendentes>>()));
        services.AddSingleton<IPublicadorEventosPedido, PublicadorEventosPedidoEmFila>();
        services.AddValidatorsFromAssemblyContaining<CriarPedidoDtoValidator>();
        return services;
    }
}
