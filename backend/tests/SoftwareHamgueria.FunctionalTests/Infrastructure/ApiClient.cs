using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using SoftwareHamgueria.Application.DTOs.Auth;
using SoftwareHamgueria.Application.DTOs.Prato;
using SoftwareHamgueria.Application.DTOs.Pedido;
using SoftwareHamgueria.Application.DTOs.Mesa;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.FunctionalTests.Infrastructure;

/// <summary>
/// Typed wrapper over the HTTP API. Every route the tests call lives here, and the JSON options are the API's own
/// (from <see cref="HamgueriaApiFactory"/>), so the tests speak exactly what the frontend receives.
/// </summary>
public sealed class ApiClient(HttpClient http, JsonSerializerOptions json)
{
    // Development credentials from appsettings.json (Auth:AdminUsername / Auth:AdminPassword).
    public const string AdminUsername = "admin";
    public const string AdminPassword = "admin123";

    public HttpClient Http => http;

    // Owner tokens of the orders this client created (ADR 0030), sent back on update and cancel like the frontend does.
    private readonly Dictionary<Guid, string> _ownerTokens = [];

    public string? TokenDonoDe(Guid pedidoId) => _ownerTokens.GetValueOrDefault(pedidoId);

    public JsonSerializerOptions Json => json;

    /// <summary>
    /// A comanda name no other test uses, so tests never see each other's orders.
    /// Keep the prefix short: names are limited to 60 characters and the suffix takes 33.
    /// </summary>
    public static string ClienteUnico(string prefix = "Cliente") => $"{prefix}-{Guid.NewGuid():N}";

    public Task<T?> ReadAsync<T>(HttpResponseMessage response) => response.Content.ReadFromJsonAsync<T>(json);

    /// <summary>Reads an error body, asserting it is <c>application/problem+json</c> (ADR 0022).</summary>
    public async Task<ProblemBody> ReadProblemAsync(HttpResponseMessage response)
    {
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = (await ReadAsync<ProblemBody>(response))!;
        Assert.Equal((int)response.StatusCode, problem.Status);
        Assert.False(string.IsNullOrEmpty(problem.TraceId));
        return problem;
    }

    // ---- auth

    public Task<HttpResponseMessage> LoginAsync(string username, string password) =>
        http.PostAsJsonAsync("/api/auth/login", new LoginDto(username, password), json);

    public async Task LoginAsAdminAsync()
    {
        var response = await LoginAsync(AdminUsername, AdminPassword);
        response.EnsureSuccessStatusCode();
        var token = await ReadAsync<TokenResponseDto>(response);
        http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token!.Token);
    }

    // ---- menu and tables

    public async Task<List<PratoRespostaDto>> ListarPratosAsync() =>
        (await http.GetFromJsonAsync<List<PratoRespostaDto>>("/api/prato", json))!;

    public async Task<List<MesaRespostaDto>> ListarMesasAsync() =>
        (await http.GetFromJsonAsync<List<MesaRespostaDto>>("/api/mesa", json))!;

    public async Task<Guid> PrimeiraMesaIdAsync() => (await ListarMesasAsync())[0].Id;

    // ---- orders

    /// <summary>A valid one-item order on the first seeded table with the first active dish.</summary>
    public async Task<CriarPedidoDto> MontarPedidoAsync(string cliente, Guid? mesaId = null, int quantidade = 1, string? observacao = null)
    {
        var prato = (await ListarPratosAsync()).First(d => d.Ativo);
        return new CriarPedidoDto(mesaId ?? await PrimeiraMesaIdAsync(), cliente, [new ItemPedidoDto(prato.Id, quantidade, observacao)]);
    }

    public Task<HttpResponseMessage> EnviarPedidoAsync(CriarPedidoDto pedido) =>
        http.PostAsJsonAsync("/api/pedido", pedido, json);

    public async Task<PedidoRespostaDto> CriarPedidoAsync(string cliente, Guid? mesaId = null)
    {
        var response = await EnviarPedidoAsync(await MontarPedidoAsync(cliente, mesaId));
        response.EnsureSuccessStatusCode();
        var pedido = (await ReadAsync<PedidoRespostaDto>(response))!;
        if (pedido.TokenDono is not null) _ownerTokens[pedido.Id] = pedido.TokenDono;
        return pedido;
    }

    public Task<HttpResponseMessage> ObterPedidoRespostaAsync(Guid id) => http.GetAsync($"/api/pedido/{id}");

    public async Task<PedidoRespostaDto> ObterPedidoAsync(Guid id) =>
        (await http.GetFromJsonAsync<PedidoRespostaDto>($"/api/pedido/{id}", json))!;

    public Task<HttpResponseMessage> MudarStatusAsync(Guid pedidoId, StatusPedido status) =>
        http.PatchAsJsonAsync($"/api/pedido/{pedidoId}/status", status, json);

    /// <param name="ownerToken">null = the token this client got on creation; "" = send none.</param>
    public Task<HttpResponseMessage> AtualizarPedidoAsync(Guid pedidoId, AtualizarPedidoDto pedido, string? ownerToken = null) =>
        http.SendAsync(WithOwner(new HttpRequestMessage(HttpMethod.Put, $"/api/pedido/{pedidoId}")
        {
            Content = JsonContent.Create(pedido, options: json),
        }, pedidoId, ownerToken));

    /// <param name="ownerToken">null = the token this client got on creation; "" = send none.</param>
    public Task<HttpResponseMessage> CancelarAsync(Guid pedidoId, string? ownerToken = null) =>
        http.SendAsync(WithOwner(new HttpRequestMessage(HttpMethod.Patch, $"/api/pedido/{pedidoId}/cancelar"), pedidoId, ownerToken));

    private HttpRequestMessage WithOwner(HttpRequestMessage request, Guid pedidoId, string? ownerToken)
    {
        var token = ownerToken ?? TokenDonoDe(pedidoId);
        if (!string.IsNullOrEmpty(token)) request.Headers.Add("X-Token-Pedido", token);
        return request;
    }

    // ---- comandas

    public async Task<List<PedidoRespostaDto>> ObterComandaAsync(Guid mesaId, string cliente) =>
        (await http.GetFromJsonAsync<List<PedidoRespostaDto>>(
            $"/api/pedido/comanda?mesaId={mesaId}&cliente={Uri.EscapeDataString(cliente)}", json))!;

    public async Task<List<PedidoRespostaDto>> ListarPedidosDaMesaAsync(Guid mesaId) =>
        (await http.GetFromJsonAsync<List<PedidoRespostaDto>>($"/api/pedido/mesa/{mesaId}", json))!;

    public Task<HttpResponseMessage> FecharComandaAsync(Guid mesaId, string cliente) =>
        http.PostAsJsonAsync("/api/pedido/comanda/fechar", new FecharComandaDto(mesaId, cliente), json);
}
