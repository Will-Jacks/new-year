type Pessoa = { id: string; nome: string }
type Pago = { participante_id: string; valor_centavos: number }

export type Transferencia = { de: Pessoa; para: Pessoa; valor: number }
export type Acerto = {
  total: number
  pessoas: { pessoa: Pessoa; pagou: number; parte: number; saldo: number }[]
  transferencias: Transferencia[]
}

/**
 * Todos os valores são inteiros em centavos.
 * `participantes` deve vir na ordem de `criado_em` e depois `id`: os primeiros ficam com os centavos que sobram.
 */
export function calcularAcerto(participantes: Pessoa[], pagamentos: Pago[]): Acerto {
  const total = pagamentos.reduce((soma, p) => soma + p.valor_centavos, 0)
  if (participantes.length === 0) return { total, pessoas: [], transferencias: [] }

  const sobra = total % participantes.length
  const base = (total - sobra) / participantes.length

  const pessoas = participantes.map((pessoa, i) => {
    const pagou = pagamentos
      .filter((p) => p.participante_id === pessoa.id)
      .reduce((soma, p) => soma + p.valor_centavos, 0)
    const parte = base + (i < sobra ? 1 : 0)
    return { pessoa, pagou, parte, saldo: pagou - parte }
  })

  const abertos = pessoas.map(({ pessoa, saldo }) => ({ pessoa, saldo }))
  const transferencias: Transferencia[] = []
  while (true) {
    const devedor = abertos.reduce((a, b) => (b.saldo < a.saldo ? b : a))
    const credor = abertos.reduce((a, b) => (b.saldo > a.saldo ? b : a))
    const valor = Math.min(-devedor.saldo, credor.saldo)
    if (valor <= 0) break
    devedor.saldo += valor
    credor.saldo -= valor
    transferencias.push({ de: devedor.pessoa, para: credor.pessoa, valor })
  }

  return { total, pessoas, transferencias }
}
