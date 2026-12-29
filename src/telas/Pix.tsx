import { useState } from 'react'
import { Avatar } from '../componentes/Avatar'
import type { Participante } from '../lib/tipos'

/** Chaves Pix de quem cadastrou uma. Sem nenhuma, não mostra nada. */
export function Pix({ participantes }: { participantes: Participante[] }) {
  const [copiado, setCopiado] = useState('')
  const comPix = participantes.filter((p) => p.pix)
  if (comPix.length === 0) return null

  return (
    <section className="bloco">
      <h2>Pix para pagar</h2>
      <ul className="saldos">
        {comPix.map((p) => (
          <li key={p.id}>
            <Avatar id={p.id} participantes={participantes} />
            <span className="texto">
              <strong>{p.nome}</strong>
              <span className="chave">{formatarChave(p.pix!)}</span>
            </span>
            <button
              className="botao pequeno"
              aria-label={`Copiar Pix de ${p.nome}`}
              onClick={() =>
                navigator.clipboard.writeText(p.pix!).then(
                  () => setCopiado(p.id),
                  () => setCopiado(''),
                )
              }
            >
              {copiado === p.id ? 'Copiado' : 'Copiar'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Celular vira "(84) 90000-0000"; outras chaves ficam como estão. */
function formatarChave(chave: string): string {
  return chave.replace(/^(\d{2})(9\d{4})(\d{4})$/, '($1) $2-$3')
}
