// Seções das listas, na ordem em que aparecem. Os ids são os aceitos pelas colunas de mesmo nome em `itens`.

/** Lista de compras: coluna itens.refeicao. */
export const REFEICOES = [
  { id: 'ceia', nome: 'Ceia', icone: 'ceia' },
  { id: 'cafe', nome: 'Café da manhã', icone: 'cafe' },
  { id: 'almoco', nome: 'Almoço', icone: 'almoco' },
  { id: 'jantar', nome: 'Jantar', icone: 'jantar' },
] as const

/** Checklist do que levar: coluna itens.categoria. */
export const CATEGORIAS = [
  { id: 'cozinha', nome: 'Cozinha e bar', icone: 'cozinha' },
  { id: 'festa', nome: 'Decoração e festa', icone: 'festa' },
  { id: 'praia', nome: 'Praia', icone: 'praia' },
  { id: 'cama_banho', nome: 'Cama e banho', icone: 'cama' },
  { id: 'lazer', nome: 'Som e jogos', icone: 'lazer' },
  { id: 'saude_limpeza', nome: 'Saúde e limpeza', icone: 'saude' },
] as const

export type Refeicao = (typeof REFEICOES)[number]['id']
export type Categoria = (typeof CATEGORIAS)[number]['id']
export type Grupo = Refeicao | Categoria
