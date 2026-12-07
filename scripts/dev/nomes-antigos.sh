#!/bin/sh
# Spec 027, CA-10: procura nomes de domínio em inglês que o ADR 0032 trocou por português.
# Uso: sh scripts/dev/nomes-antigos.sh [raiz]   (padrão: a raiz do repositório). Sai 1 se achar algum.
#
# Fica de fora, por decisão (ADR 0032):
#   - migrations anteriores e o teste da migration de renomeação (citam as tabelas antigas por SQL);
#   - auditoria (ADR 0027), que guarda os nomes antigos no histórico;
#   - comentários (são prosa em inglês: "dish", "order");
#   - o exemplo de pedido da tela inicial (texto de interface, ver abaixo);
#   - linha marcada com "nome-antigo: <motivo>" (ex.: chave mostrada na tela, que é texto de interface).
set -u

raiz=${1:-$(cd "$(dirname "$0")/../.." && pwd)}

nomes='Dish[A-Za-z]*|I?Order(Item|Status|Response|Service|Repository|Controller|Dto|Configuration|Actor|OwnerToken|EventPublisher)[A-Za-z]*'
nomes="$nomes|ComandaClosure[A-Za-z]*|Table(Id|Name|Service|Repository|Controller|Dto|Configuration)[A-Za-z]*"
nomes="$nomes|CustomerName|OwnerToken[A-Za-z]*|IdleComanda[A-Za-z]*"
nomes="$nomes|dish|dishes|dishId|dishName|customerName|tableId|tableName|ownerToken|comandaClosed|orderId|lastOrderAt"

# HomePage.tsx: o exemplo de curl na tela é texto de interface (RN-01); muda na spec de copy do backlog da 027.
fora='/Migrations/|MigrationRenomearTests\.cs$|/Audit/|/I?Audit[A-Za-z]*\.cs$|/entities/audit/|/widgets/audit-log/|/pages/home/ui/HomePage\.tsx$'

achados=$(
  cd "$raiz" || exit 2
  find backend/src backend/tests frontend/src frontend/e2e -type f \( -name '*.cs' -o -name '*.ts' -o -name '*.tsx' \) \
    -not -path '*/bin/*' -not -path '*/obj/*' -not -path '*/node_modules/*' 2>/dev/null |
    grep -v -E "$fora" | sort |
    while IFS= read -r arquivo; do
      awk -v arquivo="$arquivo" -v nomes="(^|[^A-Za-z0-9_])($nomes)([^A-Za-z0-9_]|$)" '
        /nome-antigo:/ { next }
        {
          linha = $0
          if (linha ~ /^[ \t]*(\/\/|\/\*|\*)/) next      # linha só de comentário
          sub(/[ \t]\/\/.*$/, "", linha)                 # comentário no fim da linha
          if (linha ~ nomes) printf "%s:%d: %s\n", arquivo, NR, $0
        }' "$arquivo"
    done
)

if [ -n "$achados" ]; then
  printf '%s\n' "$achados"
  printf '\n%s nome(s) antigo(s). Troque pelo nome em português (ADR 0032) ou marque a linha com "nome-antigo: <motivo>".\n' \
    "$(printf '%s\n' "$achados" | wc -l | tr -d ' ')"
  exit 1
fi
echo "Nenhum nome antigo no código."
