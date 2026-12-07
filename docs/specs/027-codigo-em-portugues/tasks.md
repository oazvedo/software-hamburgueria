# 027. Código falando a língua do restaurante: Tasks

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

> Uma task = um objetivo, ~30 min, verificável. Os testes vão junto com o código que eles cobrem.
> Implementar com a skill `implement-task`, a spec inteira de uma vez.
> **Pré-requisito:** `git fetch origin` e `git worktree add ../software-hamgueria-027 -b feat/027-codigo-em-portugues origin/dev`.
> Todo o trabalho acontece lá; o checkout principal (com alterações sem commit) não é tocado. No worktree:
> `npm install` no `frontend/`, Docker ligado, `export npm_config_yes=false`.
> **Regra de todas as tasks:** só renomeação. Asserção de teste só muda em nome, rota ou campo. Arquivo renomeado
> com `git mv`.

## Fase 1: backend com contratos congelados (PR 1)
- [x] **T01. Domínio em português**
  - Arquivos: `Domain/Entities/{Prato,Mesa,Pedido,ItemPedido,FechamentoComanda}.cs`, `Domain/Enums/{Categoria,StatusPedido}.cs`
    (mesma ordem de valores, `[JsonStringEnumMemberName]` com o nome antigo), testes de domínio
  - Cobre: CA-10 (parcial)
  - Verificação: `dotnet test --project backend/tests/SoftwareHamgueria.UnitTests --filter-class "*.PedidoTests"` → verde

- [x] **T02. Infrastructure com nomes de banco fixados**
  - Arquivos: `Data/AppDbContext.cs`, `Data/Configurations/*` (`ToTable`/`HasColumnName` com os nomes antigos),
    `Data/DatabaseSeeder.cs`, `Repositories/*` (SQL cru sem mudança), `Messaging/{ConsumidorStatusPedido,OutboxPublicadorEventosPedido}.cs`,
    `InfrastructureModule.cs`
  - Cobre: CA-03 (a base não muda nesta fase)
  - Verificação: `dotnet ef migrations add Conferencia -p backend/src/SoftwareHamgueria.Infrastructure -s backend/src/SoftwareHamgueria.API`
    → `Up` e `Down` vazios; depois apagar os dois arquivos e restaurar o snapshot

- [x] **T03. Application: DTOs com JSON fixado, validadores, repositórios, serviços, dono do pedido e mensageria**
  - Arquivos: `DTOs/{Prato,Mesa,Pedido}/*` (`[JsonPropertyName]` com os nomes antigos), `Validators/*`,
    `Validators/NomesDoContrato.cs` (erros de validação com as chaves antigas), `Pedidos/DonoPedido.cs`,
    `Repositories/*`, `Services/*`, `Messaging/*`, `ApplicationModule.cs`, `UnitTests/Application/*`
  - Cobre: CA-07, CA-09
  - Verificação: `dotnet test --project backend/tests/SoftwareHamgueria.UnitTests` → verde

- [x] **T04. API com rotas fixadas e testes funcionais**
  - Arquivos: `Controllers/{Prato,Mesa,Pedido}Controller.cs` (`[Route("api/dish")]` etc. fixos, query e cabeçalho com
    os nomes antigos), `API.http`, `FunctionalTests/*` (classes renomeadas, rotas e payloads **sem** mudança),
    `FunctionalTests/ConsumidorStatusPedidoTests.cs` (novo)
  - Cobre: CA-02, CA-07, CA-08, CA-09, CA-11 (a auditoria segue igual)
  - Verificação: `dotnet test --solution backend/SoftwareHamgueria.slnx` → verde sem mudar rota ou JSON nos testes;
    `cd frontend && npm run e2e:real` com a API do worktree → verde

## Fase 2: frontend interno (PR 2)
- [x] **T05. Entities `prato`, `mesa`, `pedido`**
  - Arquivos: `entities/{prato,mesa,pedido}/**`, `shared/api/queryKeys.ts`
  - Cobre: CA-01 (parcial)
  - Verificação: `cd frontend && npm test -- entities` → verde; `npm run build` → ok

- [x] **T06. Features, widgets e pages**
  - Arquivos: `features/{adicionar-prato,enviar-pedido,gerenciar-pedido,alterar-proprio-pedido,selecionar-mesa,fechar-comanda}/**`,
    `widgets/{catalogo-cardapio,pedido-json,comandas-esquecidas,fila-cozinha,mesas-cozinha,barra-cozinha}/**`,
    `pages/{cardapio,status-pedido,comandas-mesa,producao}/**`, imports em `pages/comanda`, `widgets/header`, `shared/mocks`
  - Cobre: CA-01, CA-02
  - Verificação: `cd frontend && npm test && npm run lint && npm run build` → verde; `sh scripts/ui/gate.sh` → sai 0

- [x] **T07. Rotas de tela em português com redirecionamento**
  - Arquivos: `app/router/routes.tsx` (`/cardapio`, `/pedido/:id`; `/menu` e `/order/:id` redirecionam), links internos,
    `app/router/routes.test.tsx` (novo), `e2e/*` (rotas de tela)
  - Cobre: CA-05
  - Verificação: `cd frontend && npm test -- routes && npm run e2e` → verde

## Fase 3: contrato da API e banco em português (PR 3, atômico)
- [x] **T08. Migration de renomeação, triggers e testes dela**
  - Arquivos: tirar `ToTable`/`HasColumnName` das `Configurations`, `Migrations/<data>_RenomearParaPortugues.cs`
    (escrita à mão: `RenameTable`, `RenameColumn`, `RenameIndex`, `RENAME CONSTRAINT` de `PK_*`/`FK_*`, triggers
    `audit_changes` recriados com `'AtualizadoEm'`, `Down` inverso), `AppDbContextModelSnapshot.cs`, SQL cru do
    `PedidoRepository`, `AuditQueryValidator.AuditedTables` e `AuditRepository` (filtro com o nome antigo),
    `FunctionalTests/MigrationRenomearTests.cs` (novo)
  - Cobre: CA-03, CA-04, CA-11
  - Verificação:
    - `grep -E "Drop|AddColumn|CreateTable" backend/src/SoftwareHamgueria.Infrastructure/Migrations/*_RenomearParaPortugues.cs` → só o `DROP TRIGGER` dos triggers
    - `dotnet ef migrations add Conferencia ...` → vazia; depois apagar
    - `dotnet test --project backend/tests/SoftwareHamgueria.FunctionalTests --filter-class "*.MigrationRenomearTests"` → verde

- [x] **T09. Contrato da API em português**
  - Arquivos: tirar `[JsonPropertyName]`, `[JsonStringEnumMemberName]` e o `NomesDoContrato`; `Controllers/*` com as
    rotas, queries e cabeçalho novos; `API.http`; `FunctionalTests/*` (`ApiClient`, rotas, payloads, chaves de `errors`)
  - Cobre: CA-02, CA-07, CA-08, CA-09
  - Verificação: `dotnet test --solution backend/SoftwareHamgueria.slnx` → verde

- [x] **T10. Tela, MSW e e2e no contrato novo**
  - Arquivos: `entities/*/api/*`, `entities/*/model/types.ts`, `entities/prato/model/categories.ts`,
    `entities/pedido/model/*`, `entities/audit/model/types.ts`, `shared/mocks/*` (+ testes), `shared/api/problem.ts`,
    `entities/pedido/model/pedidoStore.ts` (`version` + `migrate`) e o teste dele, `e2e/*`
  - Cobre: CA-01, CA-05, CA-06, CA-07, CA-11
  - Verificação: `cd frontend && npm test && npm run lint && npm run build && npm run e2e` → verde;
    `npm run e2e:real` com a API do worktree numa base `hamgueria_e2e` **criada antes da fase 3** → verde;
    `sh scripts/ui/gate.sh` → sai 0

## Fase 4: fechamento (PR 4)
- [x] **T11. Conferência dos nomes antigos**
  - Arquivos: `scripts/dev/nomes-antigos.sh` (novo) e `scripts/dev/nomes-antigos.test.sh`
  - Cobre: CA-10
  - Verificação: `sh scripts/dev/nomes-antigos.test.sh` → `ok`; `sh scripts/dev/nomes-antigos.sh` → sai 0
  - Roda no CI (job `frontend`, step "Nomes antigos"), para o CA-10 não depender de alguém lembrar

- [x] **T12. Docs e skills no padrão novo**
  - Arquivos: `CLAUDE.md` (tira a nota de transição), `.claude/skills/dotnet-feature/**` e
    `.claude/skills/react-feature/**` (exemplos com `Pedido`, `IPedidoRepository`, `entities/pedido`),
    `docs/specs/README.md`, `docs/deploy/aws-ec2.md` (backup do volume antes do deploy desta versão)
  - Cobre: CA-10
  - Verificação: grep dos nomes antigos nesses arquivos → vazio; suíte completa verde; `sh scripts/deploy/smoke.sh` → ok

## Backlog
<!-- Achados da simplify e da revisão que ficam fora do escopo desta spec. Um item por linha, com o motivo. -->
- A navegação do cabeçalho mostra `~/menu`, mas a rota agora é `/cardapio`. Trocar é mudança de texto de tela (RN-01): fica para uma spec de copy.
- A tela inicial mostra `curl -X POST softwarehamgueria.com/api/order`, rota que deixou de existir na fase 3. Trocar para `/api/pedido` é texto de tela (RN-01): mesma spec de copy do item acima. Os dois viraram candidato em `docs/specs/README.md`, e o `nomes-antigos.sh` deixa a `HomePage` de fora até lá.
- Tipos internos de resumo ainda com campos em inglês (`comanda.customerName`, `mesa.tableId` em `widgets/mesas-cozinha`, `pages/comandas-mesa`, variáveis do `useFecharComanda`). Resolvido na T11.
- `SoftwareHamgueria.API.http` ainda é o `weatherforecast` do modelo do .NET: não cita nenhuma rota do Hamgueria.
