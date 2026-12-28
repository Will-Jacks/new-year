import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { gravar } from '../lib/gravar'
import type { Item, Participante } from '../lib/tipos'

type Props = {
  cliente: SupabaseClient
  listaId: string
  participantes: Participante[]
  itens: Item[]
  recarregar: () => Promise<void>
  mudarNaTela: (id: string, campos: Partial<Item>) => void
}

export function TelaLista({ cliente, listaId, participantes, itens, recarregar, mudarNaTela }: Props) {
  const [nome, setNome] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [erro, setErro] = useState('')
  const [erroDaLista, setErroDaLista] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  const comprados = itens.filter((i) => i.comprado)
  const ordenados = [...itens.filter((i) => !i.comprado), ...comprados]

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
        .insert({ lista_id: listaId, nome: nome.trim(), quantidade: quantidade.trim() })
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
      <form className="formulario" onSubmit={adicionar} noValidate>
        <div className="linha">
          <input
            name="nome"
            aria-label="Item"
            placeholder="Item"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />
          <input
            className="campo-curto"
            aria-label="Quantidade"
            placeholder="Ex.: 2 kg"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            maxLength={40}
            autoComplete="off"
          />
        </div>
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="botao" disabled={salvando}>
          Adicionar item
        </button>
      </form>

      {itens.length === 0 ? (
        <p className="ajuda">A lista está vazia. Adicione o primeiro item acima.</p>
      ) : (
        <h2>
          {comprados.length} de {itens.length} comprados
        </h2>
      )}

      {erroDaLista && (
        <p className="erro flutuante" role="alert">
          {erroDaLista} <button onClick={() => setErroDaLista('')}>Fechar</button>
        </p>
      )}

      <ul className="linhas">
        {ordenados.map((item) => (
          <li key={item.id}>
            {item.id === editandoId ? (
              <EditarItem
                cliente={cliente}
                item={item}
                aoTerminar={() => {
                  setEditandoId(null)
                  void recarregar()
                }}
                aoCancelar={() => setEditandoId(null)}
              />
            ) : (
              <div className={item.comprado ? 'item comprado' : 'item'}>
                <label className="marcar">
                  <input
                    type="checkbox"
                    checked={item.comprado}
                    onChange={(e) => void mudar(item.id, { comprado: e.target.checked })}
                  />
                  <span>
                    <strong>{item.nome}</strong>
                    {item.quantidade && <small>{item.quantidade}</small>}
                  </span>
                </label>
                <button className="link" onClick={() => setEditandoId(item.id)} aria-label={`Editar ${item.nome}`}>
                  Editar
                </button>
                <select
                  className={item.responsavel_id ? 'quem-leva definido' : 'quem-leva'}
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
              </div>
            )}
          </li>
        ))}
      </ul>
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
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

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
    const campos: Partial<Item> = {}
    if (nome.trim() !== original.nome) campos.nome = nome.trim()
    if (quantidade.trim() !== original.quantidade) campos.quantidade = quantidade.trim()
    if (Object.keys(campos).length === 0) aoCancelar()
    else void executar(cliente.from('itens').update(campos).eq('id', item.id).select('id'))
  }

  function apagar() {
    if (confirm(`Apagar "${original.nome}" da lista?`)) {
      void executar(cliente.from('itens').delete().eq('id', item.id).select('id'))
    }
  }

  return (
    <form className="formulario editando" onSubmit={salvar} noValidate>
      <div className="linha">
        <input
          aria-label="Item"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={100}
          autoComplete="off"
          autoFocus
        />
        <input
          className="campo-curto"
          aria-label="Quantidade"
          placeholder="Ex.: 2 kg"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          maxLength={40}
          autoComplete="off"
        />
      </div>
      <p className="erro" role="alert">
        {erro}
      </p>
      <div className="acoes">
        <button className="botao" disabled={salvando}>
          Salvar
        </button>
        <button type="button" className="link" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="button" className="link perigo" disabled={salvando} onClick={apagar}>
          Apagar
        </button>
      </div>
    </form>
  )
}
