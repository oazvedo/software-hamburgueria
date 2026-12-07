# 007. Código falando a língua do restaurante: Tasks

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

> Uma task = um objetivo, ~30 min, verificável. Os testes vão junto com o código que eles cobrem.
> Implementar com a skill `implement-task`, a spec inteira de uma vez.
> **Pré-requisito:** `git worktree add ../software-hamgueria-007 -b feat/007-codigo-em-portugues dev`. Todo o trabalho
> acontece lá, e o checkout principal (com alterações sem commit) não é tocado. No worktree: `npm install` no
> `frontend/`, Docker ligado, `export npm_config_yes=false`.
> **Regra de todas as tasks:** só renomeação. Asserção de teste só muda em nome, rota ou campo. Arquivo renomeado
> com `git mv`.

## Fase 1: backend com contratos congelados (PR 1)
- [x] **T01. Domínio em português**
  - Arquivos: `Domain/Entities/*` (`Prato`, `Mesa`, `Pedido`, `ItemPedido`, `FechamentoComanda`), `Domain/Enums/*`
    (`Categoria`, `StatusPedido`, mesma ordem de valores), `UnitTests/Domain/PedidoTests.cs`
  - Cobre: CA-10 (parcial)
  - Verificação: `dotnet build backend/SoftwareHamgueria.slnx` → ok (os outros projetos são ajustados até a T04);
    `dotnet test --project backend/tests/SoftwareHamgueria.UnitTests --filter-class "*.PedidoTests"` → verde

- [x] **T02. Infrastructure com nomes de banco fixados**
  - Arquivos: `Data/AppDbContext.cs` (`DbSet`s novos), `Data/Configurations/*` (`ToTable`/`HasColumnName` com os
    nomes antigos), `Data/DatabaseSeeder.cs`, `Repositories/*`, `Messaging/ConsumidorStatusPedido.cs`,
    `InfrastructureModule.cs`
  - Cobre: CA-03 (a base não muda nesta fase)
  - Verificação: `dotnet ef migrations add Conferencia -p backend/src/SoftwareHamgueria.Infrastructure -s backend/src/SoftwareHamgueria.API`
    → `Up` e `Down` vazios; depois `dotnet ef migrations remove` com os mesmos `-p`/`-s`

- [x] **T03. Application: DTOs com JSON fixado, validadores, repositórios, serviços e mensageria**
  - Arquivos: `DTOs/{Prato,Mesa,Pedido}/*` (`[JsonPropertyName]` com os nomes antigos), `Validators/*`,
    `Repositories/*`, `Services/*`, `Messaging/*`, `ApplicationModule.cs`, `UnitTests/Application/*` (incluindo
    `Validators/` e `Messaging/`)
  - Cobre: CA-07, CA-09 (routing keys conferidas em `PedidoServiceTests`)
  - Verificação: `dotnet test --project backend/tests/SoftwareHamgueria.UnitTests` → verde
  - Nota: as chaves de `errors` do FluentValidation seguem o nome da propriedade. Nesta fase, fixar com
    `OverridePropertyName` ou um `PropertyNameResolver` que leia o `[JsonPropertyName]`, para `customerName`
    continuar saindo igual.
  - Feito: `Validators/NomesDoContrato.cs` registra o `PropertyNameResolver` num `[ModuleInitializer]` e devolve o
    nome do `[JsonPropertyName]` com a primeira letra maiúscula (`CustomerName`, `Items[0].Quantity`), então os testes
    de validador não mudaram de asserção. Os enums usam `[JsonStringEnumMemberName]` com o nome antigo.

- [x] **T04. API com rotas fixadas e testes funcionais**
  - Arquivos: `Controllers/{Prato,Mesa,Pedido}Controller.cs` (`[Route("api/dish")]` etc. fixos), `API.http`,
    `FunctionalTests/*` (classes renomeadas, rotas e payloads **sem** mudança)
  - Cobre: CA-02, CA-07, CA-08, CA-09
  - Verificação: `dotnet test --solution backend/SoftwareHamgueria.slnx` → verde sem mudar nenhuma rota ou JSON
    nos testes; `cd frontend && npm run e2e:real` com a API do worktree → verde
  - Feito: 146 testes verdes (138 antigos + 8 novos em `ConsumidorStatusPedidoTests`); `e2e:real` 6/6 e `e2e` 6/6 com
    a tela sem mudança. Migration de conferência saiu com `Up`/`Down` vazios e foi descartada.
  - Extra (CA-09): `ConsumidorStatusPedido.TentarLerStatus` lê o status da fila pelos nomes em inglês (`Done`), que
    ficam para sempre (ADR 0026). O consumidor segue desligado no `InfrastructureModule`, como antes.

## Fase 2: frontend interno (PR 2)
- [x] **T05. Entities `prato`, `mesa`, `pedido`**
  - Arquivos: `entities/{prato,mesa,pedido}/**` (tipos, API, store, UI e testes), `shared/api/queryKeys.ts`
  - Cobre: CA-01 (parcial)
  - Verificação: `cd frontend && npm test -- entities` → verde; `npm run build` → ok

- [x] **T06. Features, widgets e pages**
  - Arquivos: `features/{adicionar-prato,enviar-pedido,gerenciar-pedido,selecionar-mesa,fechar-comanda}/**`,
    `widgets/{catalogo-cardapio,pedido-json}/**`, `pages/{cardapio,status-pedido,pedidos-mesa,producao}/**`,
    `pages/comanda/**`, `widgets/header/**` (imports)
  - Cobre: CA-01, CA-02
  - Verificação: `cd frontend && npm test && npm run lint && npm run build` → verde; `sh scripts/ui/gate.sh` → sai 0

- [x] **T07. Rotas de tela em português com redirecionamento**
  - Arquivos: `app/router/routes.tsx` (`/cardapio`, `/pedido/:id`; `/menu` e `/order/:id` redirecionam),
    links internos (`PedidoCard` etc.), `app/router/routes.test.tsx` (novo), `e2e/*` (rotas de tela)
  - Cobre: CA-05
  - Verificação: `cd frontend && npm test -- routes && npm run e2e` → verde
  - Feito (fase 2): Vitest 75/75 (3 novos em `app/router/routes.test.tsx`), `e2e` 6/6, build, lint e
    `sh scripts/ui/gate.sh` verdes. Os campos do JSON (`tableId`, `customerName`, `items`...), as ações do store
    ligadas a eles (`setTable`, `setCustomerName`) e o JSON mostrado no painel do pedido ficam para a fase 3.

## Fase 3: contrato da API e banco em português (PR 3, atômico)
- [ ] **T08. Migration de renomeação e testes dela**
  - Arquivos: tirar `ToTable`/`HasColumnName` das `Configurations`, `Migrations/<data>_RenomearParaPortugues.cs`
    (escrita à mão: `RenameTable`, `RenameColumn`, `RenameIndex`, `RENAME CONSTRAINT` de `PK_*`/`FK_*`, `Down`
    inverso), `AppDbContextModelSnapshot.cs`, `FunctionalTests/MigrationRenomearTests.cs` (novo)
  - Cobre: CA-03, CA-04
  - Verificação:
    - `grep -E "Drop|AddColumn|CreateTable" backend/src/SoftwareHamgueria.Infrastructure/Migrations/*_RenomearParaPortugues.cs` → vazio
    - `dotnet ef migrations add Conferencia ...` → vazia (o snapshot bate com o modelo); depois `remove`
    - `dotnet test --project backend/tests/SoftwareHamgueria.FunctionalTests --filter-class "*.MigrationRenomearTests"` → verde

- [ ] **T09. Contrato da API em português**
  - Arquivos: tirar `[JsonPropertyName]` e o resolver da T03; `Controllers/*` com `[Route("api/prato")]`,
    `[Route("api/mesa")]`, `[Route("api/pedido")]` e as sub-rotas novas (`desativar`, `ativar`, `cancelar`,
    `comanda/fechar`, `mesa/{mesaId}`, query `mesaId`/`cliente`); enums com valores em português; `API.http`;
    `FunctionalTests/*` (`ApiClient`, rotas, payloads, chaves de `errors`)
  - Cobre: CA-02, CA-07, CA-08, CA-09
  - Verificação: `dotnet test --solution backend/SoftwareHamgueria.slnx` → verde

- [ ] **T10. Tela, MSW e e2e no contrato novo**
  - Arquivos: `entities/*/api/*`, `entities/*/model/types.ts`, `entities/prato/model/categories.ts`,
    `entities/pedido/model/{statusPedido,pedidoJson}.ts`, `shared/mocks/{data,handlers,validation}.ts` (+ testes),
    `shared/api/problem.ts` (comentário de exemplo), `entities/pedido/model/pedidoStore.ts` (`version: 1` +
    `migrate`) e `pedidoStore.test.ts`, `e2e/*`
  - Cobre: CA-01, CA-05, CA-06, CA-07
  - Verificação: `cd frontend && npm test && npm run lint && npm run build && npm run e2e` → verde;
    `npm run e2e:real` com a API do worktree numa base `hamgueria_e2e` **criada antes da fase 3** (sobe pela
    migration nova) → verde; `sh scripts/ui/gate.sh` → sai 0

## Fase 4: fechamento (PR 4)
- [ ] **T11. Conferência dos nomes antigos**
  - Arquivos: `scripts/dev/nomes-antigos.sh` (novo) e `scripts/dev/nomes-antigos.test.sh`
  - Cobre: CA-10
  - Verificação: `sh scripts/dev/nomes-antigos.test.sh` → `ok`; `sh scripts/dev/nomes-antigos.sh` → sai 0

- [ ] **T12. Docs e skills no padrão novo**
  - Arquivos: `CLAUDE.md` (tira a nota de transição), `.claude/skills/dotnet-feature/**` e
    `.claude/skills/react-feature/**` (exemplos com `Pedido`, `IPedidoRepository`, `entities/pedido`),
    `docs/specs/README.md` (candidatos citam `Prato.Preco`, `GET /api/pedido`; roadmap com a 007),
    `docs/deploy/aws-ec2.md` (backup do volume antes do deploy desta versão)
  - Cobre: CA-10
  - Verificação: `grep -rn -E "\bDish\b|OrderService|/api/order" CLAUDE.md .claude/skills/dotnet-feature .claude/skills/react-feature` → vazio;
    `sh scripts/ui/gate.sh` → sai 0; suíte completa (`dotnet test --solution ...`, `npm test`, `npm run e2e`) verde;
    `sh scripts/deploy/smoke.sh` → ok

## Backlog
<!-- Achados da simplify e da revisão que ficam fora do escopo desta spec. Um item por linha, com o motivo. -->
- Nomes dos métodos de teste ainda em inglês (`PostDish_Valid_Returns201`); o `DisplayName` já está em português.
  Decidir na T11 se entram na conferência de nomes antigos ou viram exceção.
- Avisos `NU1902`/`NU1903` de vulnerabilidade em `System.Security.Cryptography.Pkcs` e `.Xml` 9.0.0 (dependência
  transitiva), anteriores a esta spec.
- O rótulo da navegação continua `~/menu` com a rota em `/cardapio`: mudar o texto de tela fica fora desta spec
  (RN-01). Candidato a uma spec de copy.
