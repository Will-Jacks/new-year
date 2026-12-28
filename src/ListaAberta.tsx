import type { SupabaseClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { lerIdentidade, salvarIdentidade } from './lib/identidade'
import { criarCliente } from './lib/supabase'
import type { Lista, Participante } from './lib/tipos'
import { Aviso } from './telas/Aviso'
import { QuemEVoce } from './telas/QuemEVoce'

type Dados = { cliente: SupabaseClient; lista: Lista | null; participantes: Participante[] }

async function buscarDados(cliente: SupabaseClient, listaId: string): Promise<Dados> {
  const [lista, participantes] = await Promise.all([
    cliente.from('listas').select('id, nome').eq('id', listaId).maybeSingle(),
    cliente.from('participantes').select('id, nome').order('criado_em').order('id'),
  ])
  const erro = lista.error ?? participantes.error
  if (erro) throw erro
  return { cliente, lista: lista.data, participantes: participantes.data ?? [] }
}

export function ListaAberta({ listaId }: { listaId: string }) {
  const [cliente] = useState(() => criarClienteOuErro(listaId))
  const [dados, setDados] = useState<Dados | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [euId, setEuId] = useState(() => lerIdentidade(listaId))
  const [trocando, setTrocando] = useState(false)

  const recarregar = useCallback(async () => {
    if (typeof cliente === 'string') return
    try {
      setDados(await buscarDados(cliente, listaId))
      setFalhou(false)
    } catch (erro) {
      console.error(erro)
      setFalhou(true)
    }
  }, [cliente, listaId])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  if (typeof cliente === 'string') return <Aviso>{cliente}</Aviso>

  if (!dados) {
    if (!falhou) return <Aviso>Abrindo a lista…</Aviso>
    return (
      <Aviso
        acao={
          <button
            className="botao"
            onClick={() => {
              setFalhou(false)
              void recarregar()
            }}
          >
            Tentar de novo
          </button>
        }
      >
        Não deu para abrir a lista. Confira sua internet.
      </Aviso>
    )
  }

  const { lista, participantes } = dados
  if (!lista) return <Aviso>Link inválido. Peça o link no grupo.</Aviso>

  const eu = participantes.find((p) => p.id === euId)

  function escolher(participante: Participante) {
    salvarIdentidade(listaId, participante.id)
    setEuId(participante.id)
    setTrocando(false)
  }

  if (!eu || trocando) {
    return (
      <QuemEVoce
        cliente={cliente}
        lista={lista}
        participantes={participantes}
        euId={eu?.id}
        aoEscolher={escolher}
        recarregar={recarregar}
      />
    )
  }

  return (
    <>
      <header className="topo topo-compacto">
        <h1>{lista.nome}</h1>
        <button className="trocar" onClick={() => setTrocando(true)}>
          <span>{eu.nome}</span> <u>Trocar</u>
        </button>
      </header>
      <main className="conteudo">
        <p>Tudo certo, {eu.nome}. Os itens da lista chegam na próxima etapa.</p>
      </main>
    </>
  )
}

function criarClienteOuErro(listaId: string): SupabaseClient | string {
  try {
    return criarCliente(listaId)
  } catch (erro) {
    return erro instanceof Error ? erro.message : 'Configuração inválida.'
  }
}
