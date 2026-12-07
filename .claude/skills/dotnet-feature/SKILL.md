---
name: dotnet-feature
description: Receita para criar ou alterar uma entidade, endpoint, service, repositório, mensagem RabbitMQ ou migration no backend .NET do Software Hamgueria (DDD em Domain/Application/Infrastructure/API, repositórios que persistem a própria escrita, DTOs record, controllers em /api/<entidade>, JWT Admin). Use sempre que for mexer em backend/.
---

# Skill: dotnet-feature

Regras completas nos ADRs 0004 a 0010, 0032 (nomes), 0014, 0021 (validação) e 0022 (erros). Esta skill é a **receita passo a passo**, escrita a partir do código
que já existe. Os exemplos usam `Mesa`, o recurso mais simples; para outra entidade, troque o nome
(domínio em português, sufixo técnico em inglês, ADR 0032). **Copie o padrão existente; não "melhore" a base sem um ADR.**

## Ordem dos passos (cada passo compila antes do próximo)

### 1. Domain: entidade (`SoftwareHamgueria.Domain/Entities/Mesa.cs`)
```csharp
namespace SoftwareHamgueria.Domain.Entities;

public class Mesa
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public DateTime CriadoEm { get; private set; }
    public DateTime AtualizadoEm { get; private set; }
    public bool Ativo { get; private set; }

    protected Mesa() { }                     // EF Core

    public Mesa(string nomeMesa)
    {
        Id = Guid.NewGuid();                 // o domínio gera o id (ValueGeneratedNever na configuração)
        Nome = nomeMesa;
        Ativo = true;
        CriadoEm = DateTime.UtcNow;
        AtualizadoEm = DateTime.UtcNow;
    }

    public void Atualizar(string nomeMesa) { Nome = nomeMesa; AtualizadoEm = DateTime.UtcNow; }
    public void Desativar() => Ativo = false;
    public void Ativar() => Ativo = true;
}
```
Setters privados, mudanças por métodos com nome, datas em UTC, nada de atributos de EF.
Enums novos vão em `Domain/Enums/` com namespace `SoftwareHamgueria.Domain.Entities` (como os atuais).

### 2. Application: porta do repositório (`Application/Repositories/IMesaRepository.cs`)
```csharp
public interface IMesaRepository
{
    Task AdicionarAsync(Mesa mesa);
    Task AtualizarAsync(Mesa mesa);
    Task<Mesa?> ObterPorIdAsync(Guid id);
    Task<IEnumerable<Mesa>> ListarAsync();
}
```
Consultas específicas (ex.: `ListarPorMesaAsync`) entram aqui com nome que descreve o filtro.

### 3. Infrastructure: configuração (`Infrastructure/Data/Configurations/MesaConfiguration.cs`)
```csharp
public class MesaConfiguration : IEntityTypeConfiguration<Mesa>
{
    public void Configure(EntityTypeBuilder<Mesa> builder)
    {
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedNever();
        builder.Property(t => t.Nome).IsRequired().HasMaxLength(Limits.NomeMesa);
        builder.Property(t => t.Ativo).HasDefaultValue(true);
    }
}
```
Registre no `AppDbContext`: um `DbSet<Mesa> Mesas => Set<Mesa>();` e
`modelBuilder.ApplyConfiguration(new MesaConfiguration());`. A tabela e as colunas saem com os nomes da entidade
(`Mesas`, `Nome`, `CriadoEm`). FKs com `OnDelete(DeleteBehavior.Restrict)`, exceto filhos de agregado
(ex.: `ItemPedido`), que usam `Cascade`. Tabela nova de domínio ganha o trigger de auditoria na migration (ADR 0027).

### 4. Infrastructure: repositório (`Infrastructure/Repositories/MesaRepository.cs`)
```csharp
public class MesaRepository(AppDbContext context) : IMesaRepository
{
    public async Task AdicionarAsync(Mesa mesa)
    {
        await context.Mesas.AddAsync(mesa);
        await context.SaveChangesAsync();          // ADR 0006: o repositório persiste a própria escrita
    }

    public async Task AtualizarAsync(Mesa mesa)
    {
        context.Mesas.Update(mesa);
        await context.SaveChangesAsync();
    }

    public Task<Mesa?> ObterPorIdAsync(Guid id) => context.Mesas.FirstOrDefaultAsync(t => t.Id == id);
    public async Task<IEnumerable<Mesa>> ListarAsync() => await context.Mesas.ToListAsync();
}
```
Se o DTO precisa de navegação, faça `Include` aqui (veja `PedidoRepository`). Registre no `InfrastructureModule.cs`:
`services.AddScoped<IMesaRepository, MesaRepository>();`

### 5. Migration
```bash
dotnet ef migrations add AdicionarMesa \
  -p backend/src/SoftwareHamgueria.Infrastructure -s backend/src/SoftwareHamgueria.API
```
Revise o arquivo gerado (tabela, colunas, tamanhos, índices, FKs). **Não** rode `database update`: a migration é
aplicada no próximo `dotnet run` (ADR 0005). Se a entidade precisa de dados iniciais, acrescente no `DatabaseSeeder`
sem quebrar a guarda `if (context.Pratos.Any()) return;`.

### 6. Application: DTOs (`Application/DTOs/Mesa/`)
```csharp
public record CriarMesaDto(string Nome);
public record AtualizarMesaDto(string Nome);
public record MesaRespostaDto(Guid Id, string Nome, bool Ativo, DateTime CriadoEm, DateTime AtualizadoEm);
```
Um arquivo por DTO (`CriarMesaDto.cs`, ...). No JSON, os campos saem em camelCase (`nome`, `criadoEm`). Enums vão
como o tipo do Domain e viram string no JSON (`"Pronto"`).

### 7. Application: service
`Application/Services/Interfaces/IMesaService.cs` + `Application/Services/MesaService.cs`:
```csharp
public class MesaService(IMesaRepository repository, IValidator<AtualizarMesaDto> updateValidator) : IMesaService
{
    public async Task<MesaRespostaDto> AtualizarAsync(Guid id, AtualizarMesaDto dto)
    {
        await updateValidator.ValidateAndThrowAsync(dto);          // ADR 0021: valida antes de tocar no repositório
        var mesa = await repository.ObterPorIdAsync(id) ?? throw new NotFoundException("Mesa não encontrada.");
        mesa.Atualizar(dto.Nome.Trim());
        await repository.AtualizarAsync(mesa);
        return ToDto(mesa);
    }

    public async Task<MesaRespostaDto?> ObterPorIdAsync(Guid id)
    {
        var mesa = await repository.ObterPorIdAsync(id);
        return mesa is null ? null : ToDto(mesa);
    }

    private static MesaRespostaDto ToDto(Mesa t) => new(t.Id, t.Nome, t.Ativo, t.CriadoEm, t.AtualizadoEm);
}
```
Regras: validar → carregar → regra de negócio → método da entidade → **uma** escrita de repositório → (publicar evento) → DTO.
- Entrada inválida: validador FluentValidation em `Application/Validators/<Entidade>/<Dto>Validator.cs`, mensagens em
  português com `WithName("<campo para o cliente>")`, limites de `Validators/Limits.cs` (ADR 0021).
- Não encontrado: `NotFoundException`. Regra do restaurante violada: `BusinessRuleException`. Ambas de
  `Application/Exceptions/`, com mensagem em português para o cliente. Nunca `KeyNotFoundException` nem
  `InvalidOperationException` (o framework lança os mesmos tipos, ADR 0022).
- Se a operação precisa gravar dois agregados juntos, **pare**: isso pede o ADR de Unit of Work (ADR 0006).
- Registre no `ApplicationModule.cs`: `services.AddScoped<IMesaService, MesaService>();`

### 8. Eventos (só se a spec pedir)
Injete `IPublicadorEventosPedido` e publique **antes** da escrita do repositório (outbox, ADR 0031): `publisher.Publish("order.created", pedido.Id.ToString())`.
`Publish` grava no outbox (sem salvar) e deve vir **antes** da escrita do repositório, que salva os dois juntos; o envio é em segundo plano (ADR 0031).
Routing key `<agregado>.<evento-no-passado>` no exchange `hamgueria.orders` (ADR 0010). A fila fica em inglês (ADR 0032). Outro agregado com eventos
próprios = nova porta em `Application/Messaging/` + implementação em `Infrastructure/Messaging/`, decidido no `plan.md`.

### 9. API: controller (`API/Controllers/MesaController.cs`)
```csharp
[ApiController]
[Route("api/[controller]")]
public class MesaController(IMesaService mesaService) : ControllerBase      // rota /api/mesa
{
    [HttpGet]
    public async Task<IActionResult> Listar() => Ok(await mesaService.ListarAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> ObterPorId(Guid id)
    {
        var mesa = await mesaService.ObterPorIdAsync(id);
        return mesa is null ? NotFound() : Ok(mesa);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Criar([FromBody] CriarMesaDto dto)
    {
        var mesa = await mesaService.CriarAsync(dto);
        return CreatedAtAction(nameof(ObterPorId), new { id = mesa.Id }, mesa);
    }

    [HttpPatch("{id:guid}/desativar")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Desativar(Guid id)
    {
        await mesaService.DesativarAsync(id);   // sem try/catch: o handler global vira ProblemDetails (ADR 0022)
        return NoContent();
    }
}
```
Nenhuma lógica no controller e nenhum `try/catch`: o `GlobalExceptionHandler` (`API/Errors/`) converte as exceções
em ProblemDetails (ADR 0022). Consulta que devolve `null` vira `NotFound()`. `[Authorize(Roles = "Admin")]` em toda ação que o
`plan.md` marcou como Admin (ADR 0009). Sem `DELETE` (ADR 0008).

### 10. Contrato no frontend
Todo endpoint novo ou alterado precisa, **na mesma spec**, do tipo em `entities/<x>/model/types.ts`, da função em
`entities/<x>/api/` e do handler MSW (skill `react-feature`, ADR 0013).

## Verificação
```bash
dotnet test --solution backend/SoftwareHamgueria.slnx   # testes de unidade (Application) + funcionais (endpoint), com sucesso e falha
```
Cada task inclui o cenário de sucesso e o de falha (unidade em `tests/SoftwareHamgueria.UnitTests`, endpoint em `tests/SoftwareHamgueria.FunctionalTests` usando o `ApiClient`). Para endpoints, valide também pelo
Swagger (`/swagger`) ou pelo `SoftwareHamgueria.API.http`.

## Checklist de pronto
- [ ] Entidade com setters privados, construtor `protected` vazio e métodos com nome
- [ ] Porta `IXxxRepository` na Application; implementação + registro no `InfrastructureModule`
- [ ] `XxxConfiguration` aplicada no `AppDbContext`; migration revisada
- [ ] DTOs `record` + `ToDto` privado no service; service registrado no `ApplicationModule`
- [ ] Validador por DTO de entrada, chamado no service antes do repositório; exceções de `Application/Exceptions/`
- [ ] Uma escrita de repositório por operação; evento publicado depois da escrita (se houver)
- [ ] Controller sem lógica; público/Admin conforme o `plan.md`; sem DELETE
- [ ] Tipo + API + handler MSW no frontend
- [ ] Configuração nova (ADR 0024): chave sensível nunca no `appsettings.json` nem com fallback no código; valor de dev no `appsettings.Development.json`, regra no `RequiredSettings` e variável no `.env.example` + `docker-compose.prod.yml`
- [ ] Testes de unidade e funcional (ADR 0016) verdes; `dotnet run` aplica a migration e o endpoint aparece no `/swagger`
