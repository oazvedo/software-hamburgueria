# 0026. Código com nomes de domínio em português

- **Status:** Aceito
- **Data:** 2026-12-07

## Contexto
O ADR 0004 manda escrever o código em inglês (`Dish`, `OrderService`, `CreateAsync`), com exceção só para `comanda`.
Quem estuda o projeto pensa no restaurante em português (prato, pedido, mesa) e precisa traduzir de cabeça a cada
arquivo. O resultado é uma mistura: `ComandaClosure`, `GetComandaAsync`, rotas de tela `/mesa` e `/producao` ao lado
de `/order/:id`. Os nomes em inglês também chegam aos contratos (rotas `/api/order`, campos JSON `customerName`,
tabelas `Dishes`/`Orders`), então mudar só o código deixaria duas línguas convivendo. Substitui **só a regra de
nomenclatura** do ADR 0004. Camadas, dependências e DI continuam valendo.

## Decisão
- **Termos do domínio em português, sem acento:** entidades, propriedades, enums, métodos de domínio, DTOs, rotas
  da API, campos JSON, tabelas e colunas. `Prato`, `Pedido`, `ItemPedido`, `Mesa`, `FechamentoComanda`,
  `Descricao`, `Preco`, `StatusPedido.Cancelado`.
- **Sufixos e padrões técnicos em inglês:** `Service`, `Repository`, `Dto`, `Controller`, `Configuration`,
  `Validator`, prefixo `I` de interface, sufixo `Async` e os verbos de repositório e serviço em português antes dele.
  ```csharp
  public interface IPedidoRepository
  {
      Task<Pedido?> ObterPorIdAsync(Guid id);
      Task<IEnumerable<Pedido>> ListarPorComandaAsync(Guid mesaId, string nomeCliente);
  }
  public record CriarPedidoDto(Guid MesaId, string NomeCliente, List<ItemPedidoDto> Itens);
  ```
- **Ficam em inglês:** infraestrutura sem termo de domínio (`AppDbContext`, `GlobalExceptionHandler`,
  `RequiredSettings`, `AuthController`, `/api/auth/login`, papel `Admin`), o que vem de framework (shadcn, hooks
  `use*`, `index.ts`) e a **mensageria RabbitMQ** (exchange `hamgueria.orders`, routing keys `order.*`), que é
  contrato com consumidores fora do repositório.
- **No frontend:** pastas de slice em kebab-case português (`entities/pedido`, `features/fechar-comanda`), tipos e
  componentes em PascalCase português com sufixo técnico em inglês quando houver (`PedidoCard`, `useEnviarPedido`).
- **Textos de interface** continuam em português, como antes.
- **Transição:** a spec 007 migra o código existente por etapas. Até ela terminar, quem edita um arquivo segue o
  nome que já está nele. Código novo depois da spec 007 segue só esta regra.

## Alternativas consideradas
- **Manter o ADR 0004 (tudo em inglês):** é o padrão da indústria, mas mantém a tradução mental e a mistura que
  já existe nas rotas de tela.
- **Tudo em português, inclusive os sufixos (`RepositorioPedido`, `ServicoPedido`, `ObterAsync` → `ObterAssincrono`):**
  briga com o vocabulário do .NET e do React (`Controller`, `DbContext`, `useQuery`) e com toda a documentação de
  referência.
- **Português com acento (`Descrição`, `Preço`):** C# aceita, mas quebra em nomes de arquivo, no TypeScript com
  ferramentas que não normalizam Unicode e na busca com grep.
- **Só o código interno, com contratos (API, banco) em inglês para sempre:** evita migration e quebra de contrato,
  mas deixa `[JsonPropertyName("customerName")]` e `HasColumnName("CustomerName")` em todo DTO e configuração.

## Consequências
- ✅ O código usa as mesmas palavras do restaurante, das specs e das telas.
- ✅ A regra é mecânica: domínio em português, sufixo técnico em inglês.
- ⚠️ Mudança grande e quebra de contrato da API e do banco: exige migration de renomeação escrita à mão (sem
  `Drop*`) e um deploy atômico de API e tela (spec 007).
- ⚠️ Os nomes antigos continuam no histórico do git, nas specs 001 a 006 e nos ADRs anteriores, que não são reescritos.
- ⚠️ A fila continua em inglês (`order.created`), única exceção de domínio fora do português.
