import type { SupabaseClient } from '@supabase/supabase-js'
import { useId, useState, type FormEvent } from 'react'
import { formatarReais, formatarValor, lerCentavos } from '../lib/dinheiro'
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
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [novos, setNovos] = useState(0) // muda a key para limpar o formulário depois de registrar

  const total = pagamentos.reduce((soma, p) => soma + p.valor_centavos, 0)
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? ''

  return (
    <>
      <FormularioPagamento
        key={novos}
        cliente={cliente}
        listaId={listaId}
        participantes={participantes}
        inicial={{ participante_id: euId, descricao: '', valor_centavos: 0 }}
        aoTerminar={() => {
          setNovos(novos + 1)
          void recarregar()
        }}
      />

      {pagamentos.length === 0 ? (
        <p className="ajuda">Nenhum pagamento ainda. Quem passar o cartão registra aqui o total da compra.</p>
      ) : (
        <h2>Total: {formatarReais(total)}</h2>
      )}

      <ul className="linhas">
        {pagamentos.map((p) => (
          <li key={p.id}>
            {p.id === editandoId ? (
              <FormularioPagamento
                cliente={cliente}
                listaId={listaId}
                participantes={participantes}
                inicial={p}
                editarId={p.id}
                aoTerminar={() => {
                  setEditandoId(null)
                  void recarregar()
                }}
                aoCancelar={() => setEditandoId(null)}
              />
            ) : (
              <div className="pagamento">
                <div>
                  <strong>{formatarReais(p.valor_centavos)}</strong>
                  <p>{p.descricao || 'Compra'}</p>
                  <small>{nomeDe(p.participante_id)} pagou</small>
                </div>
                <button
                  className="link"
                  onClick={() => setEditandoId(p.id)}
                  aria-label={`Editar ${p.descricao || 'compra'}`}
                >
                  Editar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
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
  aoCancelar?: () => void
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
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const id = useId()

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
    const tabela = cliente.from('pagamentos')
    const novo = { participante_id: quem, descricao: descricao.trim(), valor_centavos: centavos }
    if (!editarId) {
      void executar(tabela.insert({ lista_id: listaId, ...novo }).select('id'))
      return
    }
    // Só o que mudou, para não sobrescrever a edição de outra pessoa.
    const campos: Partial<Pagamento> = {}
    if (novo.participante_id !== original.participante_id) campos.participante_id = novo.participante_id
    if (novo.descricao !== original.descricao) campos.descricao = novo.descricao
    if (novo.valor_centavos !== original.valor_centavos) campos.valor_centavos = novo.valor_centavos
    if (Object.keys(campos).length === 0) aoCancelar?.()
    else void executar(tabela.update(campos).eq('id', editarId).select('id'))
  }

  function apagar() {
    const nome = original.descricao || 'compra'
    if (confirm(`Apagar o pagamento "${nome}" de ${formatarReais(original.valor_centavos)}?`)) {
      void executar(cliente.from('pagamentos').delete().eq('id', editarId!).select('id'))
    }
  }

  return (
    <form className={editarId ? 'formulario editando' : 'formulario'} onSubmit={salvar} noValidate>
      <div className="linha">
        <div className="campo">
          <label htmlFor={`${id}-quem`}>Quem pagou</label>
          <select id={`${id}-quem`} value={quem} onChange={(e) => setQuem(e.target.value)}>
            {participantes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={`${id}-valor`}>Total da compra (R$)</label>
          <input
            id={`${id}-valor`}
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>
      <div className="campo">
        <label htmlFor={`${id}-descricao`}>Descrição</label>
        <input
          id={`${id}-descricao`}
          placeholder="Ex.: Carnes no Atacadão"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <p className="erro" role="alert">
        {erro}
      </p>
      <div className="acoes">
        <button className="botao" disabled={salvando}>
          {editarId ? 'Salvar' : 'Registrar pagamento'}
        </button>
        {editarId && (
          <>
            <button type="button" className="link" onClick={aoCancelar}>
              Cancelar
            </button>
            <button type="button" className="link perigo" disabled={salvando} onClick={apagar}>
              Apagar
            </button>
          </>
        )}
      </div>
    </form>
  )
}
