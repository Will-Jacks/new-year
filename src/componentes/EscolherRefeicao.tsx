import { REFEICOES, type Refeicao } from '../lib/refeicoes'
import { Icone } from './Icone'

type Props = { valor: Refeicao | null; aoMudar: (valor: Refeicao | null) => void }

/** Tocar de novo na refeição escolhida desmarca. */
export function EscolherRefeicao({ valor, aoMudar }: Props) {
  return (
    <div className="refeicoes" role="group" aria-label="Refeição">
      {REFEICOES.map(({ id, nome, icone }) => (
        <button key={id} type="button" aria-pressed={id === valor} onClick={() => aoMudar(id === valor ? null : id)}>
          <Icone nome={icone} />
          {nome}
        </button>
      ))}
    </div>
  )
}
