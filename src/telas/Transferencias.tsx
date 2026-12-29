import type { SupabaseClient } from '@supabase/supabase-js'
import { useState } from 'react'
import { Avatar } from '../componentes/Avatar'
import { Icone } from '../componentes/Icone'
import type { Transferencia } from '../lib/acerto'
import { formatarReais } from '../lib/dinheiro'
import { gravar } from '../lib/gravar'
import type { Participante, Quitacao } from '../lib/tipos'

const JA_MARCADA = '23505' // unique_violation no Postgres

type Props = {
  cliente: SupabaseClient
  listaId: string
  participantes: Participante[]
  transferencias: Transferencia[]
  quitacoes: Quitacao[]
  euId: string
  recarregar: () => Promise<void>
}

/** O que falta pagar, com botão para marcar, e o que já foi pago. */
export function Transferencias({
  cliente,
  listaId,
  participantes,
  transferencias,
  quitacoes,
  euId,
  recarregar,
}: Props) {
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? ''

  async function executar(consulta: () => Promise<string | null>) {
    setSalvando(true)
    setErro((await consulta()) ?? '')
    await recarregar()
    setSalvando(false)
  }

  async function quitar({ de, para, valor }: Transferencia): Promise<string | null> {
    // Se quem paga e quem recebe marcarem ao mesmo tempo, os dois usam o mesmo número e o banco só aceita um.
    const anteriores = quitacoes.filter((q) => q.de_id === de.id && q.para_id === para.id).map((q) => q.numero)
    const resposta = await cliente
      .from('quitacoes')
      .insert({
        lista_id: listaId,
        de_id: de.id,
        para_id: para.id,
        valor_centavos: valor,
        numero: Math.max(0, ...anteriores) + 1,
      })
      .select('id')
    if (resposta.error?.code === JA_MARCADA) return null
    return gravar(Promise.resolve(resposta))
  }

  function textoDoBotao({ de, para }: Transferencia) {
    if (de.id === euId) return 'Já paguei'
    if (para.id === euId) return 'Já recebi'
    return 'Marcar como pago'
  }

  const caminho = (de: string, para: string) => (
    <span className="caminho" aria-hidden="true">
      <Avatar id={de} participantes={participantes} />
      <Icone nome="seta" />
      <Avatar id={para} participantes={participantes} />
    </span>
  )

  return (
    <section className="bloco">
      <div className="titulo-contado">
        <h2>Quem paga quem</h2>
        {quitacoes.length > 0 && (
          <span>
            {quitacoes.length} de {quitacoes.length + transferencias.length} pagos
          </span>
        )}
      </div>
      <p className="erro" role="alert">
        {erro}
      </p>

      {transferencias.length === 0 && <p>{quitacoes.length > 0 ? 'Tudo pago!' : 'Ninguém deve nada.'}</p>}

      <ul className="transferencias">
        {transferencias.map((t) => (
          <li key={`${t.de.id}-${t.para.id}`}>
            {caminho(t.de.id, t.para.id)}
            <p>
              {t.de.nome} paga <strong>{formatarReais(t.valor)}</strong> para {t.para.nome}
            </p>
            <button
              className={t.de.id === euId || t.para.id === euId ? 'botao' : 'botao claro'}
              disabled={salvando}
              onClick={() => void executar(() => quitar(t))}
            >
              {textoDoBotao(t)}
            </button>
          </li>
        ))}
        {quitacoes.map((q) => (
          <li key={q.id} className="paga">
            {caminho(q.de_id, q.para_id)}
            <p>
              {nomeDe(q.de_id)} pagou <strong>{formatarReais(q.valor_centavos)}</strong> para {nomeDe(q.para_id)}
            </p>
            <span className="selo">
              <Icone nome="certo" />
              Pago
            </span>
            <button
              className="botao-texto"
              disabled={salvando}
              aria-label={`Desmarcar pagamento de ${nomeDe(q.de_id)} para ${nomeDe(q.para_id)}`}
              onClick={() =>
                void executar(() => gravar(cliente.from('quitacoes').delete().eq('id', q.id).select('id')))
              }
            >
              Desmarcar
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
