import { CATEGORIAS, REFEICOES, type Grupo } from '../lib/grupos'
import { Icone } from './Icone'

type Props = { paraLevar: boolean; valor: Grupo | null; aoMudar: (valor: Grupo | null) => void }

/** Refeição, nas compras, ou categoria, no que levar. Tocar de novo na escolhida desmarca. */
export function EscolherGrupo({ paraLevar, valor, aoMudar }: Props) {
  return (
    <div className="grupos" role="group" aria-label={paraLevar ? 'Categoria' : 'Refeição'}>
      {(paraLevar ? CATEGORIAS : REFEICOES).map(({ id, nome, icone }) => (
        <button key={id} type="button" aria-pressed={id === valor} onClick={() => aoMudar(id === valor ? null : id)}>
          <Icone nome={icone} />
          {nome}
        </button>
      ))}
    </div>
  )
}
