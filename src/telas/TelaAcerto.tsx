import type { SupabaseClient } from '@supabase/supabase-js'
import { useState } from 'react'
import { Avatar } from '../componentes/Avatar'
import { Icone } from '../componentes/Icone'
import { calcularAcerto } from '../lib/acerto'
import { formatarReais } from '../lib/dinheiro'
import { montarResumo, textoDaParte } from '../lib/resumo'
import type { Pagamento, Participante } from '../lib/tipos'
import { Pix } from './Pix'

type Props = {
  cliente: SupabaseClient
  nomeDaLista: string
  participantes: Participante[]
  pagamentos: Pagamento[]
  euId: string
  recarregar: () => Promise<void>
}

export function TelaAcerto({ cliente, nomeDaLista, participantes, pagamentos, euId, recarregar }: Props) {
  // Guarda o texto copiado: se os valores mudarem, o botão volta a "Copiar resumo".
  const [copiado, setCopiado] = useState('')
  const [copiaManual, setCopiaManual] = useState(false)

  const acerto = calcularAcerto(participantes, pagamentos)
  const resumo = montarResumo(nomeDaLista, acerto, participantes)
  const partes = textoDaParte(acerto)

  const pix = <Pix cliente={cliente} participantes={participantes} euId={euId} recarregar={recarregar} />

  if (acerto.total === 0) {
    return (
      <>
        <div className="vazio">
          <h2>Ainda não há pagamentos</h2>
          <p>Registre as compras na aba Pagamentos para ver quem paga quem.</p>
        </div>
        {pix}
      </>
    )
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
      <section className="destaque">
        {acerto.divisaoIgual ? (
          <>
            <p>Para cada um</p>
            <p className={partes.length > 14 ? 'valor longo' : 'valor'}>{partes}</p>
            <p>Total gasto: {formatarReais(acerto.total)}</p>
          </>
        ) : (
          <>
            <p>Total gasto</p>
            <p className="valor">{formatarReais(acerto.total)}</p>
            <p>Cada um paga só as compras de que participou.</p>
          </>
        )}
        <button className="botao dourado" onClick={() => void copiar()}>
          <Icone nome={copiado === resumo ? 'certo' : 'copiar'} />
          {copiado === resumo ? 'Resumo copiado' : 'Copiar resumo'}
        </button>
      </section>

      {copiaManual && (
        <div className="bloco formulario">
          <label>
            Não deu para copiar sozinho. Selecione o texto e copie:
            <textarea readOnly rows={12} value={resumo} onFocus={(e) => e.target.select()} />
          </label>
        </div>
      )}

      {pix}

      <section className="bloco">
        <h2>Quem paga quem</h2>
        {acerto.transferencias.length === 0 ? (
          <p>Ninguém deve nada.</p>
        ) : (
          <ul className="transferencias">
            {acerto.transferencias.map((t) => (
              <li key={`${t.de.id}-${t.para.id}`}>
                <span className="caminho" aria-hidden="true">
                  <Avatar id={t.de.id} participantes={participantes} />
                  <Icone nome="seta" />
                  <Avatar id={t.para.id} participantes={participantes} />
                </span>
                <p>
                  {t.de.nome} paga <strong>{formatarReais(t.valor)}</strong> para {t.para.nome}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bloco">
        <h2>Por pessoa</h2>
        <ul className="saldos">
          {acerto.pessoas.map(({ pessoa, pagou, parte, saldo }) => (
            <li key={pessoa.id}>
              <Avatar id={pessoa.id} participantes={participantes} />
              <span className="texto">
                <strong>{pessoa.nome}</strong>
                <small>Pagou {formatarReais(pagou)}</small>
                <small>Parte: {formatarReais(parte)}</small>
              </span>
              <span className={saldo < 0 ? 'saldo deve' : saldo > 0 ? 'saldo recebe' : 'saldo'}>
                {saldo === 0 ? 'Quite' : saldo > 0 ? 'Recebe' : 'Deve'}
                {saldo !== 0 && <strong>{formatarReais(Math.abs(saldo))}</strong>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
