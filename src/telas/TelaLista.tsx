import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Avatar } from '../componentes/Avatar'
import { BotaoApagar } from '../componentes/BotaoApagar'
import { useDesfazer } from '../componentes/Desfazer'
import { EscolherGrupo } from '../componentes/EscolherGrupo'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { apagarLinha } from '../lib/apagar'
import { gravar } from '../lib/gravar'
import { CATEGORIAS, REFEICOES, type Grupo } from '../lib/grupos'
import type { Item, Participante } from '../lib/tipos'

type Props = {
  cliente: SupabaseClient
  listaId: string
  participantes: Participante[]
  itens: Item[]
  recarregar: () => Promise<void>
  mudarNaTela: (id: string, campos: Partial<Item>) => void
  /** Mostra o checklist do que levar de casa, por categoria, em vez da lista de compras. */
  paraLevar?: boolean
  /** Aparece entre o campo de adicionar e os itens. */
  children?: ReactNode
}

export function TelaLista({
  cliente,
  listaId,
  participantes,
  itens,
  recarregar,
  mudarNaTela,
  paraLevar = false,
  children,
}: Props) {
  const [nome, setNome] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [erro, setErro] = useState('')
  const [grupo, setGrupo] = useState<Grupo | null>(null)
  const [erroDaLista, setErroDaLista] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  const comprados = itens.filter((i) => i.comprado)
  const ordenados = [...itens.filter((i) => !i.comprado), ...comprados]
  const campoDoGrupo = paraLevar ? 'categoria' : 'refeicao'
  const secoes = [...(paraLevar ? CATEGORIAS : REFEICOES), { id: null, nome: 'Outros', icone: 'outros' } as const]
    .map((secao) => ({ ...secao, itens: ordenados.filter((i) => i[campoDoGrupo] === secao.id) }))
    // No que levar, as categorias vazias também aparecem, para lembrar o que falta.
    .filter((secao) => secao.itens.length > 0 || (paraLevar && itens.length > 0 && secao.id !== null))
  const textoDeQuemLeva = (item: Item) => {
    const pessoa = participantes.find((p) => p.id === item.responsavel_id)
    return pessoa ? `${pessoa.nome} leva` : 'Quem vai levar?'
  }
  const editando = itens.find((i) => i.id === editandoId)
  const progresso = itens.length > 0 ? (comprados.length / itens.length) * 100 : 0

  async function adicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const campoNome = evento.currentTarget.elements.namedItem('nome') as HTMLInputElement
    if (!nome.trim()) {
      setErro('Escreva o nome do item.')
      return
    }
    setSalvando(true)
    const falha = await gravar(
      cliente
        .from('itens')
        .insert({
          lista_id: listaId,
          nome: nome.trim(),
          quantidade: quantidade.trim(),
          [campoDoGrupo]: grupo,
          para_levar: paraLevar,
        })
        .select('id'),
    )
    setSalvando(false)
    setErro(falha ?? '')
    if (falha) return
    setNome('')
    setQuantidade('')
    campoNome.focus()
    void recarregar()
  }

  async function mudar(id: string, campos: Partial<Item>) {
    mudarNaTela(id, campos)
    const falha = await gravar(cliente.from('itens').update(campos).eq('id', id).select('id'))
    if (falha) mudarNaTela(id, desfazer(itens, id, campos))
    setErroDaLista(falha ?? '')
    void recarregar()
  }

  return (
    <>
      <section className="destaque">
        <p className="numero">
          <strong>{comprados.length}</strong> de {itens.length} {paraLevar ? 'separados' : 'comprados'}
        </p>
        <div className="taca" aria-hidden="true">
          <div style={{ width: `${progresso}%` }} />
        </div>
      </section>

      <form className="adicionar" onSubmit={adicionar} noValidate>
        <div className="campo-adicionar">
          <input
            name="nome"
            aria-label="Item"
            placeholder={paraLevar ? 'O que levar?' : 'O que falta?'}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />
          <input
            name="quantidade"
            aria-label="Quantidade"
            placeholder="Ex.: 2 kg"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            maxLength={40}
            autoComplete="off"
            enterKeyHint="done"
          />
          <button disabled={salvando} aria-label="Adicionar item">
            <Icone nome="mais" />
          </button>
        </div>
        {nome.trim() && <EscolherGrupo paraLevar={paraLevar} valor={grupo} aoMudar={setGrupo} />}
        <p className="erro" role="alert">
          {erro}
        </p>
      </form>

      {children}

      {itens.length === 0 && (
        <div className="vazio">
          <h2>{paraLevar ? 'Nada para levar ainda' : 'A lista está vazia'}</h2>
          <p>
            {paraLevar
              ? 'Escreva acima o que o grupo precisa levar de casa.'
              : 'Escreva acima o primeiro item da festa.'}
          </p>
        </div>
      )}

      {erroDaLista && (
        <p className="erro-flutuante" role="alert">
          {erroDaLista} <button onClick={() => setErroDaLista('')}>Fechar</button>
        </p>
      )}

      {secoes.map(({ id, nome: titulo, icone, itens: daSecao }) => (
        <section key={id} className="secao" aria-label={titulo}>
          <header>
            <Icone nome={icone} />
            <h2>{titulo}</h2>
            <span>
              {daSecao.length === 0 ? 'Vazia' : `${daSecao.filter((i) => i.comprado).length} de ${daSecao.length}`}
            </span>
          </header>
          {daSecao.length > 0 && (
            <ul className="itens">
              {daSecao.map((item) => (
                <li key={item.id} className={item.comprado ? 'item comprado' : 'item'}>
                  <label className="marcar">
                    <input
                      type="checkbox"
                      checked={item.comprado}
                      onChange={(e) => void mudar(item.id, { comprado: e.target.checked })}
                    />
                    <span className="marca">
                      <Icone nome="certo" />
                    </span>
                    <span className="texto">
                      <strong>{item.nome}</strong>
                      {item.quantidade && <small>{item.quantidade}</small>}
                      {paraLevar && <small>{textoDeQuemLeva(item)}</small>}
                    </span>
                  </label>
                  <span className="quem-leva">
                    {item.responsavel_id ? (
                      <Avatar id={item.responsavel_id} participantes={participantes} />
                    ) : (
                      <span className="avatar sem-dono">
                        <Icone nome="pessoa" />
                      </span>
                    )}
                    <select
                      aria-label={`Quem leva ${item.nome}`}
                      value={item.responsavel_id ?? ''}
                      onChange={(e) => void mudar(item.id, { responsavel_id: e.target.value || null })}
                    >
                      <option value="">Quem leva?</option>
                      {participantes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                        </option>
                      ))}
                    </select>
                  </span>
                  <button
                    className="botao-icone"
                    onClick={() => setEditandoId(item.id)}
                    aria-label={`Editar ${item.nome}`}
                  >
                    <Icone nome="editar" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {editando && (
        <EditarItem
          key={editando.id}
          cliente={cliente}
          item={editando}
          aoTerminar={() => {
            setEditandoId(null)
            void recarregar()
          }}
          aoCancelar={() => setEditandoId(null)}
        />
      )}
    </>
  )
}

/** Os valores que `campos` tinha antes da mudança. */
function desfazer(itens: Item[], id: string, campos: Partial<Item>): Partial<Item> {
  const antes = itens.find((i) => i.id === id)
  if (!antes) return {}
  return Object.fromEntries(Object.keys(campos).map((c) => [c, antes[c as keyof Item]]))
}

type EditarProps = {
  cliente: SupabaseClient
  item: Item
  aoTerminar: () => void
  aoCancelar: () => void
}

function EditarItem({ cliente, item, aoTerminar, aoCancelar }: EditarProps) {
  const [original] = useState(item)
  const [nome, setNome] = useState(item.nome)
  const [quantidade, setQuantidade] = useState(item.quantidade)
  const campoDoGrupo = item.para_levar ? 'categoria' : 'refeicao'
  const [grupo, setGrupo] = useState<Grupo | null>(item[campoDoGrupo])
  const [erro, setErro] = useState('')
  const oferecerDesfazer = useDesfazer()
  const [salvando, setSalvando] = useState(false)

  async function apagar() {
    setSalvando(true)
    const resultado = await apagarLinha(cliente, 'itens', item.id)
    setSalvando(false)
    if (resultado.falha !== null) {
      setErro(resultado.falha)
      return
    }
    oferecerDesfazer(`"${original.nome}" foi apagado`, resultado.restaurar)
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
    if (!nome.trim()) {
      setErro('Escreva o nome do item.')
      return
    }
    // Só o que mudou, para não sobrescrever a edição de outra pessoa.
    const campos: Record<string, string | null> = {}
    if (nome.trim() !== original.nome) campos.nome = nome.trim()
    if (quantidade.trim() !== original.quantidade) campos.quantidade = quantidade.trim()
    if (grupo !== original[campoDoGrupo]) campos[campoDoGrupo] = grupo
    if (Object.keys(campos).length === 0) aoCancelar()
    else void executar(cliente.from('itens').update(campos).eq('id', item.id).select('id'))
  }

  return (
    <Painel titulo="Editar item" aoFechar={aoCancelar}>
      <form className="formulario" onSubmit={salvar} noValidate>
        <label>
          Item
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={100} autoComplete="off" />
        </label>
        <label>
          Quantidade
          <input
            placeholder="Ex.: 2 kg"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            maxLength={40}
            autoComplete="off"
          />
        </label>
        <EscolherGrupo paraLevar={item.para_levar} valor={grupo} aoMudar={setGrupo} />
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="botao" disabled={salvando}>
          Salvar
        </button>
        <button type="button" className="botao-texto" onClick={aoCancelar}>
          Cancelar
        </button>
        <BotaoApagar
          pergunta={`Apagar "${original.nome}" da lista?`}
          desativado={salvando}
          aoApagar={() => void apagar()}
        />
      </form>
    </Painel>
  )
}
