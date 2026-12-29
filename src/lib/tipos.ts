import type { Refeicao } from './refeicoes'

export type Lista = { id: string; nome: string }

export type Participante = { id: string; nome: string }

export type Item = {
  id: string
  nome: string
  quantidade: string
  responsavel_id: string | null
  comprado: boolean
  refeicao: Refeicao | null
}

export type Pagamento = {
  id: string
  participante_id: string
  descricao: string
  valor_centavos: number
  /** Ids de quem divide a compra. null = todos, inclusive quem entrar depois. */
  dividido_por: string[] | null
}
