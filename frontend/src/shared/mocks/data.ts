import type { Prato, Mesa } from '@/shared/api/contracts'

const now = new Date().toISOString()

export const mockPratos: Prato[] = [
  // Estagiários (Starters)
  { id: 'd1', nome: 'Bolinho de Estagiário', descricao: 'Pequeno, barato e vem em grande quantidade. Serve pra qualquer coisa.', preco: 12.9, categoria: 'Entradas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd2', nome: 'Isca de Júnior Frita', descricao: 'Crocante por fora, ainda aprendendo por dentro.', preco: 16.5, categoria: 'Entradas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd3', nome: 'Bruschetta Hello World', descricao: 'O primeiro prato que todo estagiário aprende a montar.', preco: 18.0, categoria: 'Entradas', ativo: true, criadoEm: now, atualizadoEm: now },

  // Monolitos & Microserviços (Hamburgers)
  { id: 'd4', nome: 'Burger Monolito', descricao: 'Pilha generosa de carne. Difícil de escalar, mas resolve tudo sozinho.', preco: 34.9, categoria: 'Hamburgueres', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd5', nome: 'Smash Microserviços', descricao: 'Vários burgers pequenos que se comunicam muito bem entre si.', preco: 39.9, categoria: 'Hamburgueres', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd6', nome: 'Combo Serverless', descricao: 'Aparece só quando você chama e some depois. Você paga por mordida.', preco: 32.0, categoria: 'Hamburgueres', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd7', nome: 'X-Tudo Legado', descricao: 'Ninguém sabe direito como funciona, mas está em produção há 10 anos. Não mexa.', preco: 42.0, categoria: 'Hamburgueres', ativo: true, criadoEm: now, atualizadoEm: now },

  // Clean Code / Refactor (Salads)
  { id: 'd8', nome: 'Salada Clean Code', descricao: 'Sem gambiarra, bem indentada e fácil de manter.', preco: 26.9, categoria: 'Saladas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd9', nome: 'Bowl Refactor', descricao: 'Os mesmos ingredientes de ontem, reorganizados até ficar elegante.', preco: 28.5, categoria: 'Saladas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd10', nome: 'Wrap DRY', descricao: "Don't Repeat Yourself: cada ingrediente aparece uma vez só.", preco: 24.9, categoria: 'Saladas', ativo: true, criadoEm: now, atualizadoEm: now },

  // Chopp por Cargo & Combustível (Drinks)
  { id: 'd11', nome: 'Chopp Estagiário', descricao: '150ml. Copo americano, que é o que cabe no orçamento.', preco: 6.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd12', nome: 'Chopp Júnior', descricao: '300ml. Já dá pra comemorar o primeiro deploy sem quebrar nada.', preco: 10.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd13', nome: 'Chopp Pleno', descricao: '500ml. Pint cheia: você já sabe o que está fazendo.', preco: 14.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd14', nome: 'Chopp Sênior', descricao: '700ml. Caneca respeitável pra quem revisa o PR dos outros.', preco: 18.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd15', nome: 'Chopp Tech Lead', descricao: '1 litro. Metade é pra aguentar as reuniões de alinhamento.', preco: 26.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd16', nome: 'Chopp Arquiteto', descricao: 'Torre de 3 litros. Os diagramas ficam mais abstratos a cada gole.', preco: 70.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd17', nome: 'Black Coffee (sem açúcar)', descricao: 'Amargo como a alma do dev na sexta às 18h.', preco: 8.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd18', nome: 'Energético Deploy Sexta', descricao: '500ml de coragem pra subir em produção antes do fim de semana.', preco: 14.0, categoria: 'Bebidas', ativo: true, criadoEm: now, atualizadoEm: now },

  // Deploy em Produção (Dessert)
  { id: 'd19', nome: 'Brownie Merge Conflict', descricao: 'Duas massas que não queriam se juntar, resolvidas no capricho.', preco: 19.9, categoria: 'Sobremesas', ativo: true, criadoEm: now, atualizadoEm: now },
  { id: 'd20', nome: 'Pudim CI/CD', descricao: 'Passou em todos os testes e foi entregue liso, sem furos.', preco: 17.5, categoria: 'Sobremesas', ativo: true, criadoEm: now, atualizadoEm: now },
]

export const mockMesas: Mesa[] = Array.from({ length: 8 }, (_, i) => ({
  id: `t${i + 1}`,
  nome: `Mesa ${String(i + 1).padStart(2, '0')}`,
  ativo: true,
  criadoEm: now,
  atualizadoEm: now,
}))
