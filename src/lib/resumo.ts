import type { Acerto } from './acerto'
import { formatarReais } from './dinheiro'

/** "R$ 33,33", ou "R$ 33,33 ou R$ 33,34" quando sobram centavos. */
export function textoDaParte({ pessoas }: Acerto): string {
  const partes = [...new Set(pessoas.map((p) => p.parte))].sort((a, b) => a - b)
  return partes.map(formatarReais).join(' ou ')
}

/** Texto para o WhatsApp, onde *asteriscos* viram negrito. */
export function montarResumo(nomeDaLista: string, acerto: Acerto): string {
  const transferencias = acerto.transferencias.map(
    (t) => `${t.de.nome} paga ${formatarReais(t.valor)} para ${t.para.nome}`,
  )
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
    '*Transferências*',
    ...(transferencias.length > 0 ? transferencias : ['Ninguém deve nada.']),
  ].join('\n')
}
