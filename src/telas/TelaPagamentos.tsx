import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { Avatar } from '../componentes/Avatar'
import { BotaoApagar } from '../componentes/BotaoApagar'
import { useDesfazer } from '../componentes/Desfazer'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { quemDivide } from '../lib/acerto'
import { formatarReais, formatarValor, lerCentavos } from '../lib/dinheiro'
import { apagarLinha } from '../lib/apagar'
import { gravar } from '../lib/gravar'
import type { Pagamento, Participante } from '../lib/tipos'

type Props = {
  cliente: SupabaseClient
  listaId: string
  participantes: Participante[]
  pagamentos: Pagamento[]
  euId: string
  recarregar: () => Promise<void>
}

export function TelaPagamentos({ cliente, listaId, participantes, pagamentos, euId, recarregar }: Props) {
  // 'novo', o id do pagamento em edição, ou null com o painel fechado.
  const [aberto, setAberto] = useState<string | null>(null)

  const total = pagamentos.reduce((soma, p) => soma + p.valor_centavos, 0)
  const textoDaDivisao = (p: Pagamento) => {
    const membros = quemDivide(participantes, p.dividido_por)
    if (membros.length === participantes.length) return null
    if (membros.length === 1) return `Só para ${membros[0].nome}`
    return `Dividido entre ${new Intl.ListFormat('pt-BR').format(membros.map((m) => m.nome))}`
  }
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? ''
  const editando = pagamentos.find((p) => p.id === aberto)

  return (
    <>
      <section className="destaque">
        <p>Total gasto</p>
        <p className="valor">{formatarReais(total)}</p>
        <button className="botao dourado" onClick={() => setAberto('novo')}>
          <Icone nome="mais" />
          Registrar pagamento
        </button>
      </section>

      {pagamentos.length === 0 && (
        <div className="vazio">
          <h2>Nenhum pagamento ainda</h2>
          <p>Quem passar o cartão registra aqui o total da compra.</p>
        </div>
      )}

      <ul className="itens">
        {pagamentos.map((p) => (
          <li key={p.id} className="item pagamento">
            <Avatar id={p.participante_id} participantes={participantes} />
            <span className="texto">
              <strong>{p.descricao || 'Compra'}</strong>
              <small>{nomeDe(p.participante_id)} pagou</small>
              {textoDaDivisao(p) && <small>{textoDaDivisao(p)}</small>}
            </span>
            <strong className="quantia">{formatarReais(p.valor_centavos)}</strong>
            <button
              className="botao-icone"
              onClick={() => setAberto(p.id)}
              aria-label={`Editar ${p.descricao || 'compra'}`}
            >
              <Icone nome="editar" />
            </button>
          </li>
        ))}
      </ul>

      {(aberto === 'novo' || editando) && (
        <FormularioPagamento
          key={aberto}
          cliente={cliente}
          listaId={listaId}
          participantes={participantes}
          inicial={editando ?? { participante_id: euId, descricao: '', valor_centavos: 0, dividido_por: null }}
          editarId={editando?.id}
          aoTerminar={() => {
            setAberto(null)
            void recarregar()
          }}
          aoCancelar={() => setAberto(null)}
        />
      )}
    </>
  )
}

type FormularioProps = {
  cliente: SupabaseClient
  listaId: string
  participantes: Participante[]
  inicial: Omit<Pagamento, 'id'>
  editarId?: string
  aoTerminar: () => void
  aoCancelar: () => void
}

function FormularioPagamento({
  cliente,
  listaId,
  participantes,
  inicial,
  editarId,
  aoTerminar,
  aoCancelar,
}: FormularioProps) {
  const [original] = useState(inicial)
  const [quem, setQuem] = useState(inicial.participante_id)
  const [descricao, setDescricao] = useState(inicial.descricao)
  const [valor, setValor] = useState(inicial.valor_centavos ? formatarValor(inicial.valor_centavos) : '')
  // Ids marcados em "Quem participou".
  const [marcados, setMarcados] = useState(() => quemDivide(participantes, inicial.dividido_por).map((p) => p.id))
  const [erro, setErro] = useState('')
  const oferecerDesfazer = useDesfazer()
  const [salvando, setSalvando] = useState(false)

  const todos = participantes.every((p) => marcados.includes(p.id))

  async function apagar() {
    setSalvando(true)
    const resultado = await apagarLinha(cliente, 'pagamentos', editarId!)
    setSalvando(false)
    if (resultado.falha !== null) {
      setErro(resultado.falha)
      return
    }
    oferecerDesfazer(`"${original.descricao || 'Compra'}" foi apagado`, resultado.restaurar)
    aoTerminar()
  }

  async function executar(consulta: Parameters<typeof gravar>[0]) {
    setSalvando(true)
    const falha = await gravar(consulta)
    setSalvando(false)
    if (falha) setErro(falha)
    else aoTerminar()
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    const centavos = lerCentavos(valor)
    if (centavos === null) {
      setErro('Confira o valor. Exemplo: 1.234,56')
      return
    }
    if (marcados.length === 0) {
      setErro('Marque pelo menos uma pessoa em "Quem participou".')
      return
    }
    const tabela = cliente.from('pagamentos')
    const novo = {
      participante_id: quem,
      descricao: descricao.trim(),
      valor_centavos: centavos,
      dividido_por: todos ? null : participantes.filter((p) => marcados.includes(p.id)).map((p) => p.id),
    }
    if (!editarId) {
      void executar(tabela.insert({ lista_id: listaId, ...novo }).select('id'))
      return
    }
    // Só o que mudou, para não sobrescrever a edição de outra pessoa.
    const campos: Partial<Pagamento> = {}
    if (novo.participante_id !== original.participante_id) campos.participante_id = novo.participante_id
    if (novo.descricao !== original.descricao) campos.descricao = novo.descricao
    if (novo.valor_centavos !== original.valor_centavos) campos.valor_centavos = novo.valor_centavos
    if (String(novo.dividido_por) !== String(original.dividido_por)) campos.dividido_por = novo.dividido_por
    if (Object.keys(campos).length === 0) aoCancelar()
    else void executar(tabela.update(campos).eq('id', editarId).select('id'))
  }

  return (
    <Painel titulo={editarId ? 'Editar pagamento' : 'Registrar pagamento'} aoFechar={aoCancelar}>
      <form className="formulario" onSubmit={salvar} noValidate>
        <label>
          Total da compra
          <span className="campo-valor">
            R$
            <input
              inputMode="decimal"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              autoComplete="off"
            />
          </span>
        </label>
        <label>
          Quem pagou
          <select value={quem} onChange={(e) => setQuem(e.target.value)}>
            {participantes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Descrição
          <input
            placeholder="Ex.: Carnes no Atacadão"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />
        </label>
        <div role="group" aria-label="Quem participou">
          <div className="titulo-pessoas">
            <span>Quem participou</span>
            <button
              type="button"
              className="botao-texto"
              onClick={() => setMarcados(todos ? [] : participantes.map((p) => p.id))}
            >
              {todos ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
          </div>
          <div className="pessoas">
            {participantes.map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  checked={marcados.includes(p.id)}
                  onChange={(e) =>
                    setMarcados(e.target.checked ? [...marcados, p.id] : marcados.filter((id) => id !== p.id))
                  }
                />
                <Avatar id={p.id} participantes={participantes} />
                {p.nome}
              </label>
            ))}
          </div>
        </div>
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="botao" disabled={salvando}>
          {editarId ? 'Salvar' : 'Registrar'}
        </button>
        <button type="button" className="botao-texto" onClick={aoCancelar}>
          Cancelar
        </button>
        {editarId && (
          <BotaoApagar
            pergunta={`Apagar "${original.descricao || 'Compra'}", de ${formatarReais(original.valor_centavos)}?`}
            desativado={salvando}
            aoApagar={() => void apagar()}
          />
        )}
      </form>
    </Painel>
  )
}
