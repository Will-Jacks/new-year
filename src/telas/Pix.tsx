import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { Avatar } from '../componentes/Avatar'
import { BotaoApagar } from '../componentes/BotaoApagar'
import { useDesfazer } from '../componentes/Desfazer'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { gravar } from '../lib/gravar'
import { chaveParaCopiar } from '../lib/pix'
import type { Participante } from '../lib/tipos'

type Props = {
  cliente: SupabaseClient
  participantes: Participante[]
  euId: string
  recarregar: () => Promise<void>
}

/** Uma chave Pix por pessoa, com botão de copiar. */
export function Pix({ cliente, participantes, euId, recarregar }: Props) {
  const [copiado, setCopiado] = useState('')
  // 'novo', o id da pessoa em edição, ou null com o painel fechado.
  const [aberto, setAberto] = useState<string | null>(null)
  const comPix = participantes.filter((p) => p.pix)
  const semPix = participantes.filter((p) => !p.pix)
  const editando = comPix.find((p) => p.id === aberto)

  return (
    <section className="bloco">
      <div className="titulo-pix">
        <h2>Pix para pagar</h2>
        {semPix.length > 0 && (
          <button className="botao-texto" onClick={() => setAberto('novo')}>
            <Icone nome="mais" />
            Adicionar Pix
          </button>
        )}
      </div>

      {comPix.length === 0 ? (
        <p>Nenhum Pix ainda. Quem vai receber pode adicionar a chave aqui.</p>
      ) : (
        <ul className="saldos">
          {comPix.map((p) => (
            <li key={p.id} className="linha-pix">
              <Avatar id={p.id} participantes={participantes} />
              <span className="texto">
                <strong>{p.nome}</strong>
                <span>{p.pix}</span>
              </span>
              <button
                className="copiar"
                aria-label={copiado === p.id ? `Pix de ${p.nome} copiado` : `Copiar Pix de ${p.nome}`}
                onClick={() =>
                  navigator.clipboard.writeText(chaveParaCopiar(p.pix!)).then(
                    () => setCopiado(p.id),
                    () => setCopiado(''),
                  )
                }
              >
                <Icone nome={copiado === p.id ? 'certo' : 'copiar'} />
              </button>
              <button className="botao-icone" onClick={() => setAberto(p.id)} aria-label={`Editar Pix de ${p.nome}`}>
                <Icone nome="editar" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {(editando || (aberto === 'novo' && semPix.length > 0)) && (
        <FormularioPix
          key={aberto}
          cliente={cliente}
          pessoas={editando ? [editando] : semPix}
          euId={euId}
          aoTerminar={() => {
            setAberto(null)
            setCopiado('')
            void recarregar()
          }}
          aoCancelar={() => setAberto(null)}
        />
      )}
    </section>
  )
}

type FormularioProps = {
  cliente: SupabaseClient
  /** Quem pode ser escolhido. Ao editar, só a pessoa da chave. */
  pessoas: Participante[]
  euId: string
  aoTerminar: () => void
  aoCancelar: () => void
}

function FormularioPix({ cliente, pessoas, euId, aoTerminar, aoCancelar }: FormularioProps) {
  const [original] = useState(pessoas[0].pix ? pessoas[0] : null)
  const [quem, setQuem] = useState((pessoas.find((p) => p.id === euId) ?? pessoas[0]).id)
  const [chave, setChave] = useState(original?.pix ?? '')
  const [erro, setErro] = useState('')
  const oferecerDesfazer = useDesfazer()
  const [salvando, setSalvando] = useState(false)

  const gravarPix = (pix: string | null) =>
    gravar(cliente.from('participantes').update({ pix }).eq('id', quem).select('id'))

  async function guardar(pix: string | null) {
    setSalvando(true)
    const falha = await gravarPix(pix)
    setSalvando(false)
    if (falha) {
      setErro(falha)
      return
    }
    if (pix === null && original) oferecerDesfazer(`Pix de ${original.nome} apagado`, () => gravarPix(original.pix))
    aoTerminar()
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!chave.trim()) setErro('Escreva a chave Pix.')
    else void guardar(chave.trim())
  }

  return (
    <Painel titulo={original ? `Pix de ${original.nome}` : 'Adicionar Pix'} aoFechar={aoCancelar}>
      <form className="formulario" onSubmit={salvar} noValidate>
        {!original && (
          <label>
            De quem é
            <select value={quem} onChange={(e) => setQuem(e.target.value)}>
              {pessoas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Chave Pix
          <input
            placeholder="Celular, CPF, e-mail ou aleatória"
            value={chave}
            onChange={(e) => setChave(e.target.value)}
            maxLength={100}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <p className="ajuda-painel">Todo mundo que tem o link da lista vê esta chave.</p>
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="botao" disabled={salvando}>
          {original ? 'Salvar' : 'Adicionar Pix'}
        </button>
        <button type="button" className="botao-texto" onClick={aoCancelar}>
          Cancelar
        </button>
        {original && (
          <BotaoApagar
            pergunta={`Apagar o Pix de ${original.nome}?`}
            desativado={salvando}
            aoApagar={() => void guardar(null)}
          />
        )}
      </form>
    </Painel>
  )
}
