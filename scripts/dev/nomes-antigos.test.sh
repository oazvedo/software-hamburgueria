#!/bin/sh
# Casos de sucesso e falha de nomes-antigos.sh (spec 027, CA-10; ADR 0016). Uso: sh scripts/dev/nomes-antigos.test.sh
set -u

SCRIPT="$(cd "$(dirname "$0")" && pwd)/nomes-antigos.sh"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
erros=0

# caso <ok|falha> <descrição> <arquivo relativo> <conteúdo>: monta um repo mínimo só com esse arquivo e roda o script
caso() {
  esperado=$1 descricao=$2 arquivo=$3 conteudo=$4
  rm -rf "$TMP/repo" && mkdir -p "$TMP/repo/backend/src" "$TMP/repo/backend/tests" "$TMP/repo/frontend/src" "$TMP/repo/frontend/e2e"
  mkdir -p "$TMP/repo/$(dirname "$arquivo")" && printf '%s\n' "$conteudo" >"$TMP/repo/$arquivo"
  if sh "$SCRIPT" "$TMP/repo" >"$TMP/saida" 2>&1; then obtido=ok; else obtido=falha; fi
  if [ "$obtido" = "$esperado" ]; then
    printf 'ok    %s\n' "$descricao"
  else
    printf 'ERRO  %s (esperado %s, obtido %s)\n' "$descricao" "$esperado" "$obtido"
    sed 's/^/      /' "$TMP/saida"
    erros=$((erros + 1))
  fi
}

caso ok    "027/CA-10: código só com nomes em português passa" \
  frontend/src/a.ts "export const pedido = { mesaId: 't1', nomeCliente: 'Ana' }"
caso falha "027/CA-10 (falha): campo antigo no frontend é apontado" \
  frontend/src/a.ts "export const pedido = { tableId: 't1' }"
caso falha "027/CA-10 (falha): tipo antigo no backend é apontado" \
  backend/src/A.cs "public class OrderService { }"
caso falha "027/CA-10 (falha): nome antigo no código, mesmo com comentário na mesma linha" \
  frontend/src/a.ts "const dish = 1 // o prato"
caso ok    "027/CA-10: comentário em inglês não conta" \
  backend/src/A.cs "// Repeated dishes merge into one item (customerName)"
caso ok    "027/CA-10: linha marcada como exceção passa" \
  frontend/src/a.ts "  dishId: i.pratoId, // nome-antigo: chave mostrada na tela"
caso ok    "027/CA-10: migration antiga fica de fora" \
  backend/src/Infra/Migrations/20260803_InitialCreate.cs "name: \"Dishes\", CustomerName = table.Column<string>()"
caso ok    "027/CA-10: auditoria fica em inglês (ADR 0027)" \
  backend/src/Domain/AuditEntry.cs "public string TableName { get; private set; }"
caso ok    "027/CA-10: palavra que só contém o nome antigo não conta" \
  frontend/src/a.ts "const PostDish_Valid = 1; const tableIdentity = 2"

if [ "$erros" -gt 0 ]; then
  printf '\n%s caso(s) com erro.\n' "$erros"
  exit 1
fi
echo "ok"
