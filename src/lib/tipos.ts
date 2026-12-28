export type Lista = { id: string; nome: string }

export type Participante = { id: string; nome: string }

export type Item = {
  id: string
  nome: string
  quantidade: string
  responsavel_id: string | null
  comprado: boolean
}

export type Pagamento = {
  id: string
  participante_id: string
  descricao: string
  valor_centavos: number
}
