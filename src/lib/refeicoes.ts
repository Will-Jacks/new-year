/** Na ordem em que aparecem na lista. Os ids são os aceitos pela coluna itens.refeicao. */
export const REFEICOES = [
  { id: 'ceia', nome: 'Ceia', icone: 'ceia' },
  { id: 'cafe', nome: 'Café da manhã', icone: 'cafe' },
  { id: 'almoco', nome: 'Almoço', icone: 'almoco' },
  { id: 'jantar', nome: 'Jantar', icone: 'jantar' },
] as const

export type Refeicao = (typeof REFEICOES)[number]['id']
