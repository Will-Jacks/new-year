type Pessoa = { id: string; nome: string }
type Pago = { participante_id: string; valor_centavos: number; dividido_por: string[] | null }
type Quitado = { de_id: string; para_id: string; valor_centavos: number }

export type Transferencia = { de: Pessoa; para: Pessoa; valor: number }
export type Acerto = {
  total: number
  /** Todas as compras são de todo mundo. */
  divisaoIgual: boolean
  /** `saldo` é o que falta: já desconta o que foi quitado. */
  pessoas: { pessoa: Pessoa; pagou: number; parte: number; saldo: number }[]
  transferencias: Transferencia[]
}

/** Quem divide a compra, na ordem de `participantes`. Sem escolha (null), são todos. */
export function quemDivide<P extends { id: string }>(participantes: P[], dividido_por: string[] | null): P[] {
  const escolhidos = participantes.filter((p) => dividido_por?.includes(p.id))
  return escolhidos.length > 0 ? escolhidos : participantes
}

/**
 * Todos os valores são inteiros em centavos.
 * `quitacoes` são transferências já feitas entre pessoas: mudam os saldos, não o total nem as partes.
 * `participantes` deve vir na ordem de `criado_em` e depois `id`: os primeiros ficam com os centavos que sobram.
 */
export function calcularAcerto(participantes: Pessoa[], pagamentos: Pago[], quitacoes: Quitado[] = []): Acerto {
  const total = pagamentos.reduce((soma, p) => soma + p.valor_centavos, 0)
  if (participantes.length === 0) return { total, divisaoIgual: true, pessoas: [], transferencias: [] }

  // Soma as compras do mesmo grupo antes de dividir, para sobrar o mínimo de centavos.
  const grupos = new Map<string, { membros: Pessoa[]; valor: number }>()
  for (const p of pagamentos) {
    const membros = quemDivide(participantes, p.dividido_por)
    const chave = membros.map((m) => m.id).join()
    const grupo = grupos.get(chave) ?? { membros, valor: 0 }
    grupo.valor += p.valor_centavos
    grupos.set(chave, grupo)
  }

  const partes = new Map(participantes.map((p) => [p.id, 0]))
  for (const { membros, valor } of grupos.values()) {
    const sobra = valor % membros.length
    const base = (valor - sobra) / membros.length
    membros.forEach((m, i) => partes.set(m.id, partes.get(m.id)! + base + (i < sobra ? 1 : 0)))
  }

  const pessoas = participantes.map((pessoa) => {
    const pagou = pagamentos
      .filter((p) => p.participante_id === pessoa.id)
      .reduce((soma, p) => soma + p.valor_centavos, 0)
    const parte = partes.get(pessoa.id)!
    const quitado = quitacoes.reduce(
      (soma, q) =>
        soma + (q.de_id === pessoa.id ? q.valor_centavos : 0) - (q.para_id === pessoa.id ? q.valor_centavos : 0),
      0,
    )
    return { pessoa, pagou, parte, saldo: pagou - parte + quitado }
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

  const divisaoIgual = [...grupos.values()].every((g) => g.membros.length === participantes.length)
  return { total, divisaoIgual, pessoas, transferencias }
}
