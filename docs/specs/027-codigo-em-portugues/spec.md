# 027. Código falando a língua do restaurante: Spec

- **Status:** Aprovada
- **Data:** 2026-12-07

## Problema
Quem estuda ou mantém o Hamgueria pensa em prato, pedido, mesa e comanda, mas o código, os endereços da API e a base
de dados falam `Dish`, `Order` e `Table`. Cada leitura exige tradução de cabeça, e o próprio sistema já mistura as
duas línguas (telas `/comandas` e `/producao` ao lado de `/order/:id`). O ADR 0032 decidiu os nomes em português. Falta
migrar o que existe sem que cliente, cozinha ou dados percebam.

## Objetivo
Todo conceito do restaurante aparece com o nome em português no código, nos endereços da API e na base de dados.
Para quem usa o restaurante, nada muda: os mesmos pratos, mesas, pedidos e comandas continuam lá.

## Histórias de usuário
- Como **quem mantém o código**, quero encontrar "pedido" e "comanda" pelo nome que uso no restaurante, para não
  traduzir a cada arquivo.
- Como **cliente**, quero que meu pedido em andamento e o link de acompanhamento continuem funcionando depois da
  atualização.
- Como **cozinha**, quero que os pedidos do dia continuem na fila depois da atualização.

## Regras de negócio
- RN-01: Só nomes mudam. Nenhuma regra, validação, permissão ou texto de tela muda nesta spec.
- RN-02: Nenhum dado gravado se perde na atualização: pratos, mesas, pedidos, itens e comandas fechadas.
- RN-03: Os avisos de eventos de pedido para outros sistemas continuam com os mesmos nomes (ADR 0032).
- RN-04: A atualização é feita por etapas, e cada etapa deixa o sistema funcionando por inteiro.
- RN-05: Os endereços antigos de acompanhamento de pedido levam ao mesmo pedido no endereço novo.

## Critérios de aceite
- **CA-01:** Dado o restaurante atualizado, quando o cliente escolhe a mesa, informa o nome, monta e envia o pedido,
  então acompanha o pedido e vê a comanda como antes.
- **CA-02:** Dado o restaurante atualizado, quando a cozinha entra, vê a fila, muda o status de um pedido, vê as
  comandas esquecidas e fecha uma comanda, então tudo funciona como antes. O cliente continua alterando e cancelando
  só o próprio pedido.
- **CA-03:** Dada uma base com pratos, mesas, pedidos com itens e comandas fechadas gravados antes da atualização,
  quando o sistema sobe atualizado, então todos continuam lá, com os mesmos valores e as mesmas ligações (item com
  seu prato, pedido com sua mesa, comanda fechada continua fechada).
- **CA-04 (falha):** Dada uma atualização da base que falha no meio, quando o sistema tenta subir, então a base fica
  como estava antes e nenhum dado se perde.
- **CA-05:** Dado um link de acompanhamento de pedido do formato antigo, quando o cliente o abre, então vê o mesmo
  pedido.
- **CA-06:** Dado um cliente que já tinha escolhido mesa e nome no navegador antes da atualização, quando ele volta,
  então mesa e nome continuam preenchidos.
- **CA-07 (falha):** Dado um pedido sem nome de comanda ou com quantidade inválida, quando é enviado, então é recusado
  e o aviso aparece junto do campo certo, como antes.
- **CA-08 (falha):** Dado alguém sem login da cozinha, quando tenta mudar status de pedido ou cadastrar prato ou mesa,
  então é recusado, como antes.
- **CA-09:** Dado um pedido criado, alterado ou cancelado, quando o evento sai para a fila, então ele tem o mesmo nome
  de antes (`order.created`, `order.updated`, `order.cancelled` e os demais `order.*`), e mudanças de status
  vindas da fila continuam sendo recebidas.
- **CA-10:** Dado o código ao fim da spec, quando se procura pelos nomes antigos dos conceitos do restaurante, então
  só aparecem nas exceções do ADR 0032 (fila, auditoria, telemetria,
  jobs, outbox e infraestrutura), nas migrations antigas e nos documentos históricos.
- **CA-11:** Dado um histórico de auditoria com alterações feitas antes da atualização, quando a cozinha consulta a
  auditoria de pedidos, pratos ou mesas, então vê as alterações de antes e as de depois, e as novas continuam com
  autor e tela.

## Impacto na linha de base
Nenhum `CA` da spec 001 muda de comportamento. Mudam só os endereços técnicos da API e os nomes na base de dados,
que a spec 001 não descreve.

## Fora de escopo
- Renomear a exchange e as routing keys da fila (ADR 0032).
- Reescrever specs 001 a 026, ADRs anteriores, diário de estudos e relatórios de auditoria (são histórico).
- Reescrever o histórico da auditoria do banco (as linhas antigas guardam os nomes antigos).
- Mudar textos de tela, regras de negócio, validações ou permissões.
- Itens de "Candidatos a spec" (ex.: preço como `decimal`, transições de status), mesmo que toquem os mesmos arquivos.
- Manter os endereços antigos da API funcionando em paralelo (tela e API sobem juntas, ADR 0023).

## Dúvidas em aberto
- Nenhuma. Decisões de escopo, sufixos e acentos aprovadas em 2026-12-07 (ADR 0032).
