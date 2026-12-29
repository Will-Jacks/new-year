import type { Acerto } from './acerto'
import { formatarReais } from './dinheiro'
import { chaveParaCopiar } from './pix'
import type { Participante, Quitacao } from './tipos'

/** "R$ 33,33", ou "R$ 33,33 ou R$ 33,34" quando sobram centavos. */
export function textoDaParte({ pessoas }: Acerto): string {
  const partes = [...new Set(pessoas.map((p) => p.parte))].sort((a, b) => a - b)
  return partes.map(formatarReais).join(' ou ')
}

/** Texto para o WhatsApp, onde *asteriscos* viram negrito. */
export function montarResumo(
  nomeDaLista: string,
  acerto: Acerto,
  participantes: Participante[],
  quitacoes: Quitacao[],
): string {
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? ''
  const pagas = quitacoes.map(
    (q) => `${nomeDe(q.de_id)} pagou ${formatarReais(q.valor_centavos)} para ${nomeDe(q.para_id)}`,
  )
  const transferencias = acerto.transferencias.map(
    (t) => `${t.de.nome} paga ${formatarReais(t.valor)} para ${t.para.nome}`,
  )
  const recebe = new Set(acerto.transferencias.map((t) => t.para.id))
  const pix = participantes.filter((p) => p.pix && recebe.has(p.id)).map((p) => `${p.nome}: ${chaveParaCopiar(p.pix!)}`)
  return [
    `*Acerto: ${nomeDaLista}*`,
    `Total: ${formatarReais(acerto.total)}`,
    ...(acerto.divisaoIgual ? [`Para cada um: ${textoDaParte(acerto)}`] : []),
    '',
    '*Quanto cada um pagou*',
    ...acerto.pessoas.map((p) => {
      const parte = acerto.divisaoIgual ? '' : ` (parte: ${formatarReais(p.parte)})`
      return `${p.pessoa.nome}: ${formatarReais(p.pagou)}${parte}`
    }),
    '',
    pagas.length > 0 ? '*Falta pagar*' : '*Transferências*',
    ...(transferencias.length > 0 ? transferencias : [pagas.length > 0 ? 'Nada, tudo pago!' : 'Ninguém deve nada.']),
    ...(pagas.length > 0 ? ['', '*Já pago*', ...pagas] : []),
    ...(pix.length > 0 ? ['', '*Pix*', ...pix] : []),
  ].join('\n')
}
