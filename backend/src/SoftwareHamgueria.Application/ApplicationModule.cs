using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SoftwareHamgueria.Application.Jobs;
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
        services.AddScoped<IAuditService, AuditService>();
        services.AddScoped<AuditRetentionJob>();
        services.TryAddSingleton(TimeProvider.System);
        services.AddValidatorsFromAssemblyContaining<CriarPedidoDtoValidator>();
        return services;
    }
}
