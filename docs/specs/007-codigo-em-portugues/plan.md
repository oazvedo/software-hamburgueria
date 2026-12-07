# 007. Código falando a língua do restaurante: Plan

- **Spec:** [spec.md](spec.md)
- **ADRs aplicados:** 0004 (camadas), 0005 (migrations no startup), 0008 (rotas `/api/<entidade-singular>`, sem
  DELETE), 0011 (FSD), 0012, 0013 (todo endpoint com handler MSW), 0016 (testes), 0018 (branch e PR), 0022, 0023
  (tela e API na mesma imagem), 0025 (fila)
- **ADRs novos propostos:** [0026](../../adr/0026-codigo-com-nomes-de-dominio-em-portugues.md) (aceito em 2026-12-07)

## Abordagem
Renomeação mecânica em quatro PRs para a `dev`, cada um com a suíte inteira verde e **zero mudança de comportamento**:
1. **Código do backend** com contratos congelados: banco, rotas e JSON fixados nos nomes antigos por atributo.
   A conferência é uma migration de teste que sai vazia.
2. **Código do frontend** com o JSON antigo.
3. **Contrato da API e banco** em português, juntos: saem as fixações, entra uma migration de renomeação escrita à
   mão, e backend, tela, MSW e e2e mudam no mesmo PR.
4. **Docs e skills.**

Arquivos renomeados com `git mv` (preserva o `blame`). O trabalho é feito num `git worktree` em
`../software-hamgueria-007` a partir da `dev`, para não tocar nas alterações sem commit do checkout principal.

## Dicionário de nomes
**Entidades e enums** (Domain)

| Atual | Novo |
|---|---|
| `Dish` (`Name`, `Description`, `Price`, `Category`, `IsActive`, `CreatedAt`, `UpdatedAt`) | `Prato` (`Nome`, `Descricao`, `Preco`, `Categoria`, `Ativo`, `CriadoEm`, `AtualizadoEm`) |
| `Table` (`TableName`, ...) | `Mesa` (`Nome`, ...) |
| `Order` (`TableId`, `Table`, `CustomerName`, `Items`, `Status`) | `Pedido` (`MesaId`, `Mesa`, `NomeCliente`, `Itens`, `Status`) |
| `OrderItem` (`OrderId`, `DishId`, `Dish`, `Quantity`, `Notes`) | `ItemPedido` (`PedidoId`, `PratoId`, `Prato`, `Quantidade`, `Observacao`) |
| `ComandaClosure` (`TableId`, `CustomerName`, `ClosedAt`) | `FechamentoComanda` (`MesaId`, `NomeCliente`, `FechadoEm`) |
| `Category`: `Starters`, `Hamburgers`, `Salads`, `Drinks`, `Dessert` | `Categoria`: `Entradas`, `Hamburgueres`, `Saladas`, `Bebidas`, `Sobremesas` |
| `OrderStatus`: `Created`, `Draft`, `Cancelled`, `Done` | `StatusPedido`: `Criado`, `Rascunho`, `Cancelado`, `Pronto` |
| `Update`, `Disable`, `Enable`, `Cancel`, `AddItem`, `UpdateStatus`, `Touch` | `Atualizar`, `Desativar`, `Ativar`, `Cancelar`, `AdicionarItem`, `AtualizarStatus`, `RenovarFechamento` |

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
| `IOrderEventPublisher`, `QueuedOrderEventPublisher`, `PendingOrderEvents`, `PendingOrderEvent` | `IPublicadorEventosPedido`, `PublicadorEventosPedidoEmFila`, `EventosPedidoPendentes`, `EventoPedidoPendente` |
| `OrderStatusConsumer` | `ConsumidorStatusPedido`. Exchange, fila e routing keys sem mudança |
| `XxxConfiguration`, `DbSet`s `Dishes`, `Tables`, `Orders`, `OrderItems`, `ComandaClosures` | `PratoConfiguration` etc., `DbSet`s `Pratos`, `Mesas`, `Pedidos`, `ItensPedido`, `FechamentosComanda` |
| `DishController`, `TableController`, `OrderController` | `PratoController`, `MesaController`, `PedidoController` |

Ficam: `AppDbContext`, `DatabaseSeeder`, `AuthController`/`AuthService`, `RequiredSettings`, `Errors/*`, `Health/*`,
`RabbitMq*`, `Limits`, `RuleExtensions`, `NotFoundException`, `BusinessRuleException`.

**Frontend**

| Atual | Novo |
|---|---|
| `entities/dish`, `entities/order`, `entities/table` | `entities/prato`, `entities/pedido`, `entities/mesa` |
| `features/add-dish-to-order`, `submit-order`, `manage-order`, `select-table`, `close-comanda` | `features/adicionar-prato`, `enviar-pedido`, `gerenciar-pedido`, `selecionar-mesa`, `fechar-comanda` |
| `widgets/menu-catalog`, `order-json` | `widgets/catalogo-cardapio`, `pedido-json` |
| `pages/menu`, `order-status`, `table-orders`, `production` | `pages/cardapio`, `status-pedido`, `pedidos-mesa`, `producao` |
| Tipos `Dish`, `DishCategory`, `Order*`, `Table`, `OrderDraft`, `CreateOrderPayload` | `Prato`, `CategoriaPrato`, `Pedido*`, `Mesa`, `RascunhoPedido`, `CriarPedidoPayload` |
| Componentes e hooks (`DishCard`, `OrderCard`, `OrderPipeline`, `StatusBadge`, `CheckoutDialog`, `TableSelect`, `AddDishButton`, `useSubmitOrder`, `useManageOrder`, `useCloseComanda`, `useOrderStore`, `orderTotal`, `orderJson`) | `PratoCard`, `PedidoCard`, `PipelinePedido`, `StatusBadge`, `CheckoutDialog`, `SelectMesa`, `AdicionarPratoButton`, `useEnviarPedido`, `useGerenciarPedido`, `useFecharComanda`, `usePedidoStore`, `totalPedido`, `pedidoJson` |
| Funções de API (`fetchDishes`, `createOrder`, ...) e `queryKeys` (`dishes`, `tables`, `order`, `tableOrders`, `allOrders`) | `listarPratos`, `criarPedido`, ... e `pratos`, `mesas`, `pedido`, `pedidosMesa`, `comandasMesa`, `todosPedidos` |
| Rotas de tela `/menu`, `/order/:id` | `/cardapio`, `/pedido/:id`. `/menu` e `/order/:id` viram redirecionamento (RN-05) |

Ficam: `app/*`, `shared/*`, `features/auth`, `widgets/header`, `pages/home`, `pages/comanda`, shadcn e átomos.

## Modelo de dados
Mesmo modelo, só os nomes mudam. Nenhuma coluna nova, nenhum tipo novo.

| Tabela atual → nova | Colunas renomeadas |
|---|---|
| `Dishes` → `Pratos` | `Name`→`Nome`, `Description`→`Descricao`, `Price`→`Preco`, `Category`→`Categoria`, `IsActive`→`Ativo`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `Tables` → `Mesas` | `TableName`→`Nome`, `IsActive`→`Ativo`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `Orders` → `Pedidos` | `TableId`→`MesaId`, `CustomerName`→`NomeCliente`, `CreatedAt`→`CriadoEm`, `UpdatedAt`→`AtualizadoEm` |
| `OrderItems` → `ItensPedido` | `OrderId`→`PedidoId`, `DishId`→`PratoId`, `Quantity`→`Quantidade`, `Notes`→`Observacao` |
| `ComandaClosures` → `FechamentosComanda` | `TableId`→`MesaId`, `CustomerName`→`NomeCliente`, `ClosedAt`→`FechadoEm` |

Migration: **`RenomearParaPortugues`** (sim; **não destrutiva**). Escrita à mão:
- `RenameTable` e `RenameColumn` para tudo acima.
- `RenameIndex` para os `IX_*`, e `migrationBuilder.Sql("ALTER TABLE ... RENAME CONSTRAINT ...")` para os `PK_*` e
  `FK_*`, para que os nomes batam com a convenção do EF e as migrations futuras não quebrem.
- `Down` faz o caminho inverso.
- Regra de revisão: o arquivo não pode ter `DropTable`, `DropColumn`, `AddColumn` nem `CreateTable`.
- O EF roda cada migration numa transação, e o DDL do PostgreSQL é transacional: uma falha no meio volta tudo (CA-04).
- As migrations antigas e o `__EFMigrationsHistory` não são editados.

Na fase 1, as configurações fixam os nomes antigos (`ToTable("Orders")`, `HasColumnName("CustomerName")`), e
`dotnet ef migrations add Conferencia` precisa gerar `Up`/`Down` vazios (a migration de conferência é apagada
depois). Na fase 3 essas fixações saem.

## Contrato da API
Fases 1 e 2: idêntico ao atual. Fase 3 (todas as rotas mudam juntas; o acesso não muda):

| Verbo | Rota atual → nova | Acesso |
|---|---|---|
| GET | `/api/dish` → `/api/prato` | Público |
| GET | `/api/dish/{id}` → `/api/prato/{id}` | Público |
| POST | `/api/dish` → `/api/prato` | Admin |
| PUT | `/api/dish/{id}` → `/api/prato/{id}` | Admin |
| PATCH | `/api/dish/{id}/disable` → `/api/prato/{id}/desativar` | Admin |
| PATCH | `/api/dish/{id}/enable` → `/api/prato/{id}/ativar` | Admin |
| GET | `/api/table`, `/api/table/{id}` → `/api/mesa`, `/api/mesa/{id}` | Público |
| POST, PUT | `/api/table`, `/api/table/{id}` → `/api/mesa`, `/api/mesa/{id}` | Admin |
| PATCH | `/api/table/{id}/disable` → `/api/mesa/{id}/desativar` | Admin |
| GET | `/api/order` → `/api/pedido` | Admin |
| GET | `/api/order/{id}` → `/api/pedido/{id}` | Público |
| GET | `/api/order/comanda?tableId=&customer=` → `/api/pedido/comanda?mesaId=&cliente=` | Público |
| GET | `/api/order/table/{tableId}` → `/api/pedido/mesa/{mesaId}` | Público |
| POST | `/api/order/comanda/close` → `/api/pedido/comanda/fechar` | Público |
| POST | `/api/order` → `/api/pedido` | Público |
| PUT | `/api/order/{id}` → `/api/pedido/{id}` | Público |
| PATCH | `/api/order/{id}/cancel` → `/api/pedido/{id}/cancelar` | Público |
| PATCH | `/api/order/{id}/status` → `/api/pedido/{id}/status` | Admin |
| POST | `/api/auth/login` (sem mudança) | Público |

Requests, respostas e códigos de status continuam os mesmos de hoje: mudam só os nomes de rota, DTO e campo.

Os campos JSON seguem os DTOs em camelCase (`mesaId`, `nomeCliente`, `itens[].pratoId`, `itens[].quantidade`,
`itens[].observacao`, `nomeMesa`, `comandaFechada`, `criadoEm`). Enums em string em português (`"Hamburgueres"`,
`"Pronto"`). As chaves de `errors` do ProblemDetails mudam junto (`nomeCliente`, `itens[1].quantidade`).

As rotas passam a ser fixas no controller (`[Route("api/pedido")]`), não mais `[controller]`. Assim, renomear a classe
nunca muda a rota em silêncio.

Eventos RabbitMQ: **sem mudança** (`hamgueria.orders`, `order.created`, `order.updated`, `order.cancelled`, consumo
de `order.status.#`). O corpo continua sendo só o id do pedido.

## Backend: arquivos
- Domain: os 5 arquivos de `Entities/` e os 2 de `Enums/` (renomeados).
- Application:
  - `DTOs/{Prato,Mesa,Pedido}/*`, `Validators/{Prato,Mesa,Pedido}/*`
  - `Repositories/I*Repository.cs`, `Services/*` e `Services/Interfaces/*`
  - `Messaging/*`, `ApplicationModule.cs`
- Infrastructure:
  - `Data/AppDbContext.cs`, `Data/Configurations/*`, `Data/DatabaseSeeder.cs`
  - `Repositories/*`, `Messaging/ConsumidorStatusPedido.cs`, `InfrastructureModule.cs`
  - `Migrations/<data>_RenomearParaPortugues.cs` (+ Designer) e `AppDbContextModelSnapshot.cs` (este gerado pelo EF)
- API: `Controllers/{Prato,Mesa,Pedido}Controller.cs`, `SoftwareHamgueria.API.http`.
- Testes:
  - Todos os arquivos de `UnitTests` e `FunctionalTests` que citam os tipos, renomeados (`PedidoServiceTests`,
    `PedidoEndpointsTests`, `PratoMesaEndpointsTests`, `FakePublicadorEventosPedido`...).
  - `ApiClient.cs` com as rotas novas.
  - Novo `MigrationRenomearTests.cs` (CA-03, CA-04).

## Frontend: arquivos
- As slices da tabela acima, com `git mv` e os `index.ts` atualizados.
- `app/router/routes.tsx` (rotas novas e redirecionamentos).
- `shared/api/queryKeys.ts`.
- `shared/mocks/{data,handlers,validation}.ts` e os testes deles: os handlers MSW respondem nas rotas e com o JSON
  da fase 3 (ADR 0013).
- `entities/pedido/model/pedidoStore.ts`: `persist` com `version: 1` e `migrate` que converte
  `{ tableId, customerName }` em `{ mesaId, nomeCliente }`. A chave `hamgueria-comanda` não muda (CA-06).
- `e2e/{cliente,cozinha,support}.ts` só onde citam rota ou campo.
- Nenhum texto de tela muda (RN-01). O `sh scripts/ui/gate.sh` precisa continuar saindo 0.

## Critérios de aceite → verificação
| CA | Como verificar | Detalhe |
|---|---|---|
| CA-01 | e2e mock e real | `npm run e2e` (cliente) e `npm run e2e:real` com a API na base `hamgueria_e2e` |
| CA-02 | e2e mock e real + funcional | `cozinha.spec.ts`; `PedidoEndpointsTests`, `ComandaEndpointsTests` |
| CA-03 | Funcional | `MigrationRenomearTests`: base migrada até `OrderItemIdGeneratedByDomain`, dados inseridos por SQL, migra até a última e confere tudo pelas entidades novas (`"007/CA-03: ..."`) |
| CA-04 | Funcional | Mesmo teste, com uma tabela `Pratos` criada antes para a renomeação falhar: a migration lança, as tabelas antigas continuam com os dados e o histórico não registra a migration |
| CA-05 | Vitest + e2e mock | Teste de rota: `/order/<id>` e `/menu` redirecionam para `/pedido/<id>` e `/cardapio` |
| CA-06 | Vitest | `pedidoStore.test.ts`: estado salvo na versão 0 (`tableId`, `customerName`) é lido como `mesaId`, `nomeCliente` |
| CA-07 | Funcional + Vitest | `PedidoEndpointsTests` (chave `nomeCliente` no `errors`), `CheckoutDialog.test.tsx` (aviso no campo) |
| CA-08 | Funcional | `PedidoEndpointsTests`/`PratoMesaEndpointsTests`: 401 sem token nas rotas Admin |
| CA-09 | Unitário + funcional | `PedidoServiceTests` confere as routing keys; `QueueResilienceTests` continua verde |
| CA-10 | Comando | `scripts/dev/nomes-antigos.sh` (novo): grep dos nomes antigos em `backend/src`, `backend/tests` e `frontend/src`, ignorando `Migrations/` com data anterior a 007 e as exceções do ADR 0026. Sai 1 se achar algo |

## Riscos e decisões pendentes
- **Migration destrutiva por engano:** se uma fixação ficar para trás ou faltar, o EF gera `Drop`/`Create`.
  - Mitigação: a regra "sem `Drop*`/`AddColumn`" na revisão, o CA-03 automatizado e o teste num dump da base de
    produção antes do deploy.
  - Fazer **backup do volume do Postgres antes do deploy** (o deploy real continua decisão do usuário).
- **Enum reordenado:** quebra os dados em silêncio. O CA-03 confere status e categoria pelo nome.
- **Deploy da fase 3:** uma aba aberta com a tela antiga chama `/api/order` e recebe 404 até recarregar. Isso é
  aceito (fora de escopo manter as duas rotas).
- **Consumidores externos da API:** não há nenhum conhecido além da tela. O `.http` e o Swagger mudam junto.
- **Diff grande:** cada PR é só renomeação. Se um teste precisar mudar de asserção, exceto nome, rota ou campo, é
  sinal de mudança de comportamento e a task para.
- **Worktree:** `node_modules` e `bin/obj` não são compartilhados. Rodar `npm install` no worktree e usar
  `npm_config_yes=false`.
