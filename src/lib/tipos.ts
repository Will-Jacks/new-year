import type { Categoria, Refeicao } from './grupos'

export type Lista = { id: string; nome: string }

export type Participante = { id: string; nome: string; pix: string | null; foto?: string }

export type Aviso = { id: string; titulo: string; texto: string }

export type Item = {
  id: string
  nome: string
  quantidade: string
  responsavel_id: string | null
  comprado: boolean
  refeicao: Refeicao | null
  /** Só no que levar. null = Outros. */
  categoria: Categoria | null
  /** true = checklist do que levar de casa; false = lista de compras. */
  para_levar: boolean
}

export type Pagamento = {
  id: string
  participante_id: string
  descricao: string
  valor_centavos: number
  /** Ids de quem divide a compra. null = todos, inclusive quem entrar depois. */
  dividido_por: string[] | null
}

/** Uma transferência do acerto que já foi feita. */
export type Quitacao = { id: string; de_id: string; para_id: string; valor_centavos: number; numero: number }
