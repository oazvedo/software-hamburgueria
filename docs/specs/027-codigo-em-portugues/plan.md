# 027. Código falando a língua do restaurante: Plan

- **Spec:** [spec.md](spec.md)
- **ADRs aplicados:** 0004 (camadas), 0005 (migrations no startup), 0008 (rotas `/api/<entidade-singular>`, sem
  DELETE), 0011 (FSD), 0012, 0013 (todo endpoint com handler MSW), 0016 (testes), 0018 (branch e PR), 0022, 0023
  (tela e API na mesma imagem), 0027 (auditoria por triggers), 0029 (jobs), 0030 (dono do pedido), 0031 (outbox)
- **ADRs novos propostos:** [0032](../../adr/0032-codigo-com-nomes-de-dominio-em-portugues.md) (aceito em 2026-12-07)

## Abordagem
Renomeação mecânica em quatro PRs para a `dev`, cada um com a suíte inteira verde e **zero mudança de comportamento**:
1. **Código do backend** com contratos congelados: banco, rotas e JSON fixados nos nomes antigos por atributo.
   A conferência é uma migration de teste que sai vazia.
2. **Código do frontend** com o JSON antigo.
3. **Contrato da API e banco** em português, juntos: saem as fixações, entra uma migration de renomeação escrita à
   mão, e backend, tela, MSW e e2e mudam no mesmo PR.
4. **Docs e skills.**

Arquivos renomeados com `git mv` (preserva o `blame`). O trabalho é feito num `git worktree` em
`../software-hamgueria-027` a partir da `origin/dev`, para não tocar nas alterações sem commit do checkout principal.

## Dicionário de nomes
**Entidades e enums** (Domain)

| Atual | Novo |
|---|---|
| `Dish` (`Name`, `Description`, `Price`, `Category`, `IsActive`, `CreatedAt`, `UpdatedAt`) | `Prato` (`Nome`, `Descricao`, `Preco`, `Categoria`, `Ativo`, `CriadoEm`, `AtualizadoEm`) |
| `Table` (`TableName`, ...) | `Mesa` (`Nome`, ...) |
| `Order` (`TableId`, `Table`, `CustomerName`, `Items`, `Status`, `OwnerTokenHash`, `IsFinal`) | `Pedido` (`MesaId`, `Mesa`, `NomeCliente`, `Itens`, `Status`, `HashTokenDono`, `Finalizado`) |
| `OrderItem` (`OrderId`, `DishId`, `Dish`, `Quantity`, `Notes`) | `ItemPedido` (`PedidoId`, `PratoId`, `Prato`, `Quantidade`, `Observacao`) |
| `ComandaClosure` (`TableId`, `CustomerName`, `ClosedAt`) | `FechamentoComanda` (`MesaId`, `NomeCliente`, `FechadoEm`) |
| `Category`: `Starters`, `Hamburgers`, `Salads`, `Drinks`, `Dessert` | `Categoria`: `Entradas`, `Hamburgueres`, `Saladas`, `Bebidas`, `Sobremesas` |
| `OrderStatus`: `Created`, `Draft`, `Cancelled`, `Done` | `StatusPedido`: `Criado`, `Rascunho`, `Cancelado`, `Pronto` |
| `Update`, `Disable`, `Enable`, `Cancel`, `AddItem`, `UpdateStatus`, `Touch`, `CanMoveTo`, `SetOwnerTokenHash` | `Atualizar`, `Desativar`, `Ativar`, `Cancelar`, `AdicionarItem`, `AtualizarStatus`, `RenovarFechamento`, `PodeIrPara`, `DefinirHashTokenDono` |

**A ordem dos valores dos enums não muda**: a base guarda o número.

**Application, Infrastructure e API**

| Atual | Novo |
|---|---|
| `IDishService`/`DishService`, `ITableService`/`TableService`, `IOrderService`/`OrderService` | `IPratoService`/`PratoService`, `IMesaService`/`MesaService`, `IPedidoService`/`PedidoService` |
| `IDishRepository`, `ITableRepository`, `IOrderRepository` (+ implementações) | `IPratoRepository`, `IMesaRepository`, `IPedidoRepository` |
| `IComandaRepository` | sem mudança |
| `GetAllAsync`, `GetByIdAsync`, `CreateAsync`, `AddAsync`, `UpdateAsync`, `DisableAsync`, `EnableAsync`, `CancelAsync`, `UpdateStatusAsync` | `ListarAsync`, `ObterPorIdAsync`, `CriarAsync`, `AdicionarAsync`, `AtualizarAsync`, `DesativarAsync`, `AtivarAsync`, `CancelarAsync`, `AtualizarStatusAsync` |
| `GetComandaAsync`, `GetTableOrdersAsync`, `CloseComandaAsync`, `GetByComandaAsync`, `GetByTableAsync`, `GetForTableAsync`, `GetAsync`, `UpsertAsync` | `ObterComandaAsync`, `ListarPedidosDaMesaAsync`, `FecharComandaAsync`, `ListarPorComandaAsync`, `ListarPorMesaAsync`, `ListarPorMesaAsync`, `ObterAsync`, `RegistrarFechamentoAsync` |
| DTOs `Create/Update/XxxResponseDto`, `OrderItemDto`, `OrderItemResponseDto`, `CloseComandaDto`, `ComandaQuery`, `TokenResponseDto`, `LoginDto` | `Criar/Atualizar/XxxRespostaDto`, `ItemPedidoDto`, `ItemPedidoRespostaDto`, `FecharComandaDto`, `ConsultaComanda`; `TokenResponseDto` e `LoginDto` sem mudança |
| Validadores, `DishRuleExtensions`, `OrderItemsRules` | seguem o DTO: `CriarPedidoDtoValidator`, `PratoRuleExtensions`, `ItensPedidoRules` |
| `IOrderEventPublisher`, `OutboxOrderEventPublisher` | `IPublicadorEventosPedido`, `OutboxPublicadorEventosPedido` |
| `OrderActor`, `OrderOwnerToken` (`Application/Orders`), `IdleComandaDto`, `ComandaOrderRow` | `AtorPedido`, `TokenDonoPedido` (`Application/Pedidos`), `ComandaEsquecidaDto`, `LinhaPedidoComanda` |
| `OrderStatusConsumer` | `ConsumidorStatusPedido`. Exchange, fila e routing keys sem mudança |
| `XxxConfiguration`, `DbSet`s `Dishes`, `Tables`, `Orders`, `OrderItems`, `ComandaClosures` | `PratoConfiguration` etc., `DbSet`s `Pratos`, `Mesas`, `Pedidos`, `ItensPedido`, `FechamentosComanda` |
| `DishController`, `TableController`, `OrderController` | `PratoController`, `MesaController`, `PedidoController` |

Ficam (ADR 0032): `AppDbContext`, `DatabaseSeeder`, `AuthController`/`AuthService`, `RequiredSettings`, `Errors/*`,
`Health/*`, `RabbitMq*`, `Audit*`, `Telemetry*`/`ClientTelemetry`, `Jobs/*`, `Outbox*` (exceto o publicador), `Limits`,
`RuleExtensions`, as exceções.

**Frontend**

| Atual | Novo |
|---|---|
| `entities/dish`, `entities/order`, `entities/table` | `entities/prato`, `entities/pedido`, `entities/mesa` (`entities/audit` fica) |
| `features/add-dish-to-order`, `submit-order`, `manage-order`, `change-own-order`, `select-table`, `close-comanda` | `features/adicionar-prato`, `enviar-pedido`, `gerenciar-pedido`, `alterar-proprio-pedido`, `selecionar-mesa`, `fechar-comanda` |
| `widgets/menu-catalog`, `order-json`, `idle-comandas`, `kitchen-queue`, `kitchen-tables`, `kitchen-top-bar` | `widgets/catalogo-cardapio`, `pedido-json`, `comandas-esquecidas`, `fila-cozinha`, `mesas-cozinha`, `barra-cozinha` (`audit-log` e `header` ficam) |
| `pages/menu`, `order-status`, `table-comandas`, `production` | `pages/cardapio`, `status-pedido`, `comandas-mesa`, `producao` |
| Tipos, componentes, hooks e funções (`Dish`, `OrderResponse`, `DishCard`, `OrderCard`, `useSubmitOrder`, `fetchDishes`, `ownerTokens`...) | `Prato`, `PedidoResposta`, `PratoCard`, `PedidoCard`, `useEnviarPedido`, `listarPratos`, `tokensDono`... |
| Chaves de query (`dishes`, `tables`, `order`, `tableOrders`, `allOrders`...) | `pratos`, `mesas`, `pedido`, `pedidosMesa`, `todosPedidos`... |
| Rotas de tela `/menu`, `/order/:id` | `/cardapio`, `/pedido/:id`. As antigas redirecionam (RN-05), como `/mesa/:tableId` já faz |

Ficam: `app/*`, `shared/*` (exceto mocks e `queryKeys`), `features/auth`, `entities/audit`, `widgets/{audit-log,header}`,
`pages/{home,comanda}`, shadcn e átomos.

## Modelo de dados
Mesmo modelo, só os nomes mudam. Nenhuma coluna nova, nenhum tipo novo.

| Tabela atual → nova | Colunas renomeadas |
|---|---|
| `Dishes` → `Pratos` | `Name`→`Nome`, `Description`→`Descricao`, `Price`→`Preco`, `Category`→`Categoria`, `IsActive`→`Ativo`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `Tables` → `Mesas` | `TableName`→`Nome`, `IsActive`→`Ativo`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `Orders` → `Pedidos` | `TableId`→`MesaId`, `CustomerName`→`NomeCliente`, `OwnerTokenHash`→`HashTokenDono`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `OrderItems` → `ItensPedido` | `OrderId`→`PedidoId`, `DishId`→`PratoId`, `Quantity`→`Quantidade`, `Notes`→`Observacao` |
| `ComandaClosures` → `FechamentosComanda` | `TableId`→`MesaId`, `CustomerName`→`NomeCliente`, `ClosedAt`→`FechadoEm` |

Ficam: `OutboxMessages`, o schema `audit` e as tabelas do Hangfire.

Migration: **`RenomearParaPortugues`** (sim; **não destrutiva**). Escrita à mão:
- `RenameTable` e `RenameColumn` para tudo acima.
- `RenameIndex` para os `IX_*`, e `ALTER TABLE ... RENAME CONSTRAINT` para os `PK_*` e `FK_*`, para que os nomes
  batam com a convenção do EF e as migrations futuras não quebrem.
- **Triggers de auditoria (ADR 0027):** o trigger segue a tabela no `RENAME`, mas o argumento dele (`'UpdatedAt'`, a
  coluna ignorada) é texto. A migration recria `audit_changes` nas 5 tabelas com `'AtualizadoEm'`.
- `Down` faz o caminho inverso.
- Regra de revisão: o arquivo não pode ter `DropTable`, `DropColumn`, `AddColumn` nem `CreateTable`.
- O EF roda cada migration numa transação, e o DDL do PostgreSQL é transacional: uma falha no meio volta tudo (CA-04).
- As migrations antigas, o `__EFMigrationsHistory` e o `audit.change_log` não são editados.

Na fase 1, as configurações fixam os nomes antigos (`ToTable("Orders")`, `HasColumnName("CustomerName")`), e
`dotnet ef migrations add Conferencia` precisa gerar `Up`/`Down` vazios (a migration de conferência é apagada
depois). O SQL cru do `OrderRepository` (comandas esquecidas) continua com os nomes antigos na fase 1 e muda na fase 3.

**Auditoria depois da fase 3:** as linhas novas do `audit.change_log` trazem `Pedidos`, `NomeCliente`; as antigas
continuam com `Orders`, `CustomerName`. O filtro por tabela (`AuditQueryValidator.AuditedTables`, `entities/audit`)
passa a usar os nomes novos e a consulta traz também as linhas do nome antigo da mesma tabela (CA-11).

## Contrato da API
Fases 1 e 2: idêntico ao atual. Fase 3 (todas as rotas mudam juntas; o acesso não muda):

| Verbo | Rota atual → nova | Acesso |
|---|---|---|
| GET | `/api/dish?active=` → `/api/prato?ativos=` | Público |
| GET | `/api/dish/{id}` → `/api/prato/{id}` | Público |
| POST, PUT | `/api/dish`, `/api/dish/{id}` → `/api/prato`, `/api/prato/{id}` | Admin |
| PATCH | `/api/dish/{id}/disable`, `/enable` → `/api/prato/{id}/desativar`, `/ativar` | Admin |
| GET | `/api/table`, `/api/table/{id}` → `/api/mesa`, `/api/mesa/{id}` | Público |
| POST, PUT | `/api/table`, `/api/table/{id}` → `/api/mesa`, `/api/mesa/{id}` | Admin |
| PATCH | `/api/table/{id}/disable` → `/api/mesa/{id}/desativar` | Admin |
| GET | `/api/order` → `/api/pedido` | Admin |
| GET | `/api/order/{id}` → `/api/pedido/{id}` | Público |
| GET | `/api/order/comandas/idle?hours=` → `/api/pedido/comandas/esquecidas?horas=` | Admin |
| GET | `/api/order/comanda?tableId=&customer=` → `/api/pedido/comanda?mesaId=&cliente=` | Público |
| GET | `/api/order/table/{tableId}` → `/api/pedido/mesa/{mesaId}` | Público |
| POST | `/api/order/comanda/close` → `/api/pedido/comanda/fechar` | Público |
| POST | `/api/order` → `/api/pedido` | Público (devolve o token do dono) |
| PUT | `/api/order/{id}` → `/api/pedido/{id}` | Dono (`X-Order-Token` → `X-Token-Pedido`) ou Admin |
| PATCH | `/api/order/{id}/cancel` → `/api/pedido/{id}/cancelar` | Dono ou Admin |
| PATCH | `/api/order/{id}/status` → `/api/pedido/{id}/status` | Admin |
| GET | `/api/audit?table=` (sem mudança na rota; os valores de `table` passam a ser os nomes novos) | Admin |
| POST | `/api/auth/login`, `/api/telemetry/*` (sem mudança) | Público |

Requests, respostas e códigos de status continuam os mesmos de hoje: mudam só os nomes de rota, DTO, campo e cabeçalho.
Os campos JSON seguem os DTOs em camelCase (`mesaId`, `nomeCliente`, `itens[].pratoId`, `itens[].quantidade`,
`itens[].observacao`, `nomeMesa`, `comandaFechada`, `tokenDono`, `criadoEm`). Enums em string em português
(`"Hamburgueres"`, `"Pronto"`). As chaves de `errors` do ProblemDetails mudam junto (`nomeCliente`, `itens[1].quantidade`).

As rotas seguem `[Route("api/[controller]")]` (ADR 0008): com `PedidoController`, a rota é `/api/pedido` (o ASP.NET não
diferencia maiúsculas). Nas fases 1 e 2, a rota antiga ficou fixa no controller só enquanto a classe já tinha o nome novo.

Eventos RabbitMQ: **sem mudança** (exchange `hamgueria.orders`, routing keys `order.*`, corpo `<id>` ou `<id>:<Status>`
com o status em inglês). O consumidor de status traduz os nomes em inglês para `StatusPedido` para sempre.

## Backend: arquivos
- Domain: `Entities/{Prato,Mesa,Pedido,ItemPedido,FechamentoComanda}.cs`, `Enums/{Categoria,StatusPedido}.cs`.
- Application: `DTOs/{Prato,Mesa,Pedido}/*`, `Validators/{Prato,Mesa,Pedido}/*`, `Validators/NomesDoContrato.cs` (fases 1 e
  2), `Pedidos/DonoPedido.cs`, `Repositories/I*Repository.cs`, `Services/*`, `Messaging/IPublicadorEventosPedido.cs`,
  `ApplicationModule.cs`, `Validators/Audit/AuditQueryValidator.cs` (fase 3).
- Infrastructure: `Data/AppDbContext.cs`, `Data/Configurations/*`, `Data/DatabaseSeeder.cs`, `Repositories/*`,
  `Messaging/{ConsumidorStatusPedido,OutboxPublicadorEventosPedido}.cs`, `InfrastructureModule.cs`,
  `Repositories/AuditRepository.cs` (fase 3, filtro com o nome antigo),
  `Migrations/<data>_RenomearParaPortugues.cs` (+ Designer) e `AppDbContextModelSnapshot.cs` (gerado pelo EF).
- API: `Controllers/{Prato,Mesa,Pedido}Controller.cs`, `SoftwareHamgueria.API.http`.
- Testes: os de `UnitTests` e `FunctionalTests` que citam os tipos, renomeados; `ApiClient.cs` com as rotas novas na
  fase 3; novos `ConsumidorStatusPedidoTests.cs` (CA-09) e `MigrationRenomearTests.cs` (CA-03, CA-04, CA-11).

## Frontend: arquivos
- As slices da tabela acima, com `git mv` e os `index.ts` atualizados. O lint de fronteiras do FSD (spec 022) continua
  no gate.
- `app/router/routes.tsx` (rotas novas e redirecionamentos, carregamento sob demanda mantido) e `routes.test.tsx`.
- `shared/api/queryKeys.ts`.
- `shared/mocks/{data,handlers,validation}.ts` e os testes deles: os handlers MSW respondem nas rotas e com o JSON
  da fase 3 (ADR 0013).
- `entities/pedido/model/pedidoStore.ts`: `persist` com `version` + `migrate` que converte `{ tableId, customerName }`
  em `{ mesaId, nomeCliente }`. Os tokens de dono guardados (`ownerTokens`) mantêm a chave de armazenamento (CA-06).
- `entities/audit/model/types.ts`: nomes novos das tabelas (fase 3).
- `e2e/*` só onde citam rota ou campo.
- Nenhum texto de tela muda (RN-01). O `sh scripts/ui/gate.sh` precisa continuar saindo 0.

## Critérios de aceite → verificação
| CA | Como verificar | Detalhe |
|---|---|---|
| CA-01 | e2e mock e real | `npm run e2e` (cliente) e `npm run e2e:real` com a API na base `hamgueria_e2e` |
| CA-02 | e2e + funcional | `cozinha.spec.ts`; `OrderEndpointsTests`, `ComandaEndpointsTests`, `IdleComandasTests`, `OrderOwnershipTests` (renomeados) |
| CA-03 | Funcional | `MigrationRenomearTests`: base migrada até a migration anterior, dados inseridos por SQL, migra até a última e confere tudo pelas entidades novas |
| CA-04 | Funcional | Mesmo teste, com uma tabela `Pratos` criada antes para a renomeação falhar: a migration lança, as tabelas antigas continuam com os dados e o histórico não registra a migration |
| CA-05 | Vitest + e2e mock | `routes.test.tsx`: `/order/<id>` e `/menu` redirecionam |
| CA-06 | Vitest | `pedidoStore.test.ts`: estado salvo na versão antiga é lido com os nomes novos |
| CA-07 | Funcional + Vitest | chave `nomeCliente` no `errors`; `CheckoutDialog.test.tsx` mostra o aviso no campo |
| CA-08 | Funcional | 401 sem token nas rotas Admin; 403 para quem não é dono |
| CA-09 | Funcional | `ConsumidorStatusPedidoTests`; os testes do outbox conferem as routing keys |
| CA-10 | Comando | `scripts/dev/nomes-antigos.sh` (novo): grep dos nomes antigos, ignorando migrations anteriores à 027 e as exceções do ADR 0032. Sai 1 se achar algo |
| CA-11 | Funcional | `MigrationRenomearTests`: alteração antes e depois da migration; `GET /api/audit?table=Pedidos` traz as duas, a nova com autor |

## Riscos e decisões pendentes
- **Migration destrutiva por engano:** se uma fixação ficar para trás ou faltar, o EF gera `Drop`/`Create`.
  - Mitigação: a regra "sem `Drop*`/`AddColumn`" na revisão, o CA-03 automatizado e o teste num dump da base de
    produção antes do deploy.
  - Fazer **backup do volume do Postgres antes do deploy** (o deploy real continua decisão do usuário).
- **Triggers de auditoria:** esquecer de recriar com `'AtualizadoEm'` faz toda atualização de `AtualizadoEm` virar
  linha de auditoria. O CA-11 cobre.
- **SQL cru:** o `OrderRepository` (comandas esquecidas) cita tabelas e colunas por texto. O compilador não pega; os
  testes de comandas esquecidas pegam.
- **Enum reordenado:** quebra os dados em silêncio. O CA-03 confere status e categoria pelo nome.
- **Deploy da fase 3:** uma aba aberta com a tela antiga chama `/api/order` e recebe 404 até recarregar. A tela já
  mostra aviso de recarregar quando um pedaço falha (spec 021), mas não para 404 de API. Isso é aceito.
- **Consumidores externos da API:** não há nenhum conhecido além da tela. O `.http` e o Swagger mudam junto.
- **Diff grande:** cada PR é só renomeação. Se um teste precisar mudar de asserção, exceto nome, rota ou campo, é
  sinal de mudança de comportamento e a task para.
