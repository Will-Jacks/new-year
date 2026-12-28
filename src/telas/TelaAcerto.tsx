import { useState } from 'react'
import { calcularAcerto } from '../lib/acerto'
import { formatarReais } from '../lib/dinheiro'
import { montarResumo, textoDaParte } from '../lib/resumo'
import type { Pagamento, Participante } from '../lib/tipos'

type Props = { nomeDaLista: string; participantes: Participante[]; pagamentos: Pagamento[] }

export function TelaAcerto({ nomeDaLista, participantes, pagamentos }: Props) {
  // Guarda o texto copiado: se os valores mudarem, o botão volta a "Copiar resumo".
  const [copiado, setCopiado] = useState('')
  const [copiaManual, setCopiaManual] = useState(false)

  const acerto = calcularAcerto(participantes, pagamentos)
  const resumo = montarResumo(nomeDaLista, acerto)

  if (acerto.total === 0) {
    return <p className="ajuda">Ainda não há pagamentos. Registre as compras na aba Pagamentos para ver o acerto.</p>
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(resumo)
      setCopiado(resumo)
      setCopiaManual(false)
    } catch {
      setCopiaManual(true)
    }
  }

  return (
    <>
      <dl className="totais">
        <div>
          <dt>Total gasto</dt>
          <dd>{formatarReais(acerto.total)}</dd>
        </div>
        <div>
          <dt>Para cada um</dt>
          <dd>{textoDaParte(acerto)}</dd>
        </div>
      </dl>

      <h2>Quem paga quem</h2>
      {acerto.transferencias.length === 0 ? (
        <p>Ninguém deve nada.</p>
      ) : (
        <ul className="etiquetas transferencias">
          {acerto.transferencias.map((t) => (
            <li key={`${t.de.id}-${t.para.id}`} className="etiqueta">
              <p>
                {t.de.nome} paga <strong>{formatarReais(t.valor)}</strong> para {t.para.nome}
              </p>
            </li>
          ))}
        </ul>
      )}

      <button className="botao" onClick={() => void copiar()}>
        {copiado === resumo ? 'Resumo copiado' : 'Copiar resumo'}
      </button>
      {copiaManual && (
        <div className="campo copia-manual">
          <label htmlFor="resumo">Não deu para copiar sozinho. Selecione o texto e copie:</label>
          <textarea id="resumo" readOnly rows={12} value={resumo} onFocus={(e) => e.target.select()} />
        </div>
      )}

      <h2>Por pessoa</h2>
      <ul className="linhas">
        {acerto.pessoas.map(({ pessoa, pagou, parte, saldo }) => (
          <li key={pessoa.id} className="saldo">
            <strong>{pessoa.nome}</strong>
            <strong className={saldo < 0 ? 'deve' : undefined}>
              {saldo > 0 && `Recebe ${formatarReais(saldo)}`}
              {saldo < 0 && `Deve ${formatarReais(-saldo)}`}
              {saldo === 0 && 'Quite'}
            </strong>
            <small>Pagou {formatarReais(pagou)}</small>
            <small>Parte: {formatarReais(parte)}</small>
          </li>
        ))}
      </ul>
    </>
  )
}
