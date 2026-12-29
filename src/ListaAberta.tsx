import type { SupabaseClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from './componentes/Avatar'
import { Icone } from './componentes/Icone'
import { lerIdentidade, salvarIdentidade } from './lib/identidade'
import { criarCliente } from './lib/supabase'
import type { Item, Lista, Pagamento, Participante } from './lib/tipos'
import { Aviso } from './telas/Aviso'
import { QuemEVoce } from './telas/QuemEVoce'
import { TelaAcerto } from './telas/TelaAcerto'
import { TelaLista } from './telas/TelaLista'
import { TelaPagamentos } from './telas/TelaPagamentos'

type Dados = {
  lista: Lista | null
  participantes: Participante[]
  itens: Item[]
  pagamentos: Pagamento[]
}

const ABAS = [
  { nome: 'Lista', icone: 'lista' },
  { nome: 'Levar', icone: 'levar' },
  { nome: 'Pagamentos', icone: 'pagamentos' },
  { nome: 'Acerto', icone: 'acerto' },
] as const

async function buscarDados(cliente: SupabaseClient, listaId: string): Promise<Dados> {
  const [lista, participantes, itens, pagamentos] = await Promise.all([
    cliente.from('listas').select('id, nome').eq('id', listaId).maybeSingle(),
    cliente.from('participantes').select('id, nome').order('criado_em').order('id'),
    cliente
      .from('itens')
      .select('id, nome, quantidade, responsavel_id, comprado, refeicao, categoria, para_levar')
      .order('criado_em', { ascending: false })
      .order('id'),
    cliente
      .from('pagamentos')
      .select('id, participante_id, descricao, valor_centavos, dividido_por')
      .order('criado_em', { ascending: false })
      .order('id'),
  ])
  const erro = lista.error ?? participantes.error ?? itens.error ?? pagamentos.error
  if (erro) throw erro
  return {
    lista: lista.data,
    participantes: participantes.data ?? [],
    itens: itens.data ?? [],
    pagamentos: pagamentos.data ?? [],
  }
}

export function ListaAberta({ listaId }: { listaId: string }) {
  const [cliente] = useState(() => criarClienteOuErro(listaId))
  const [dados, setDados] = useState<Dados | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [euId, setEuId] = useState(() => lerIdentidade(listaId))
  const [trocando, setTrocando] = useState(false)
  const [aba, setAba] = useState<(typeof ABAS)[number]['nome']>('Lista')
  const [fotos, setFotos] = useState<Record<string, string>>({})
  const ultimaBusca = useRef(0)

  const recarregar = useCallback(async () => {
    if (typeof cliente === 'string') return
    // Só a busca mais recente vale: respostas podem chegar fora de ordem.
    const busca = ++ultimaBusca.current
    try {
      const novos = await buscarDados(cliente, listaId)
      if (busca !== ultimaBusca.current) return
      setDados(novos)
      setFalhou(false)
    } catch (erro) {
      if (busca !== ultimaBusca.current) return
      console.error(erro)
      setFalhou(true)
    }
  }, [cliente, listaId])

  useEffect(() => {
    if (typeof cliente === 'string') return
    void recarregar()

    const canal = cliente
      .channel(`lista:${listaId}`)
      .on('broadcast', { event: 'mudou' }, () => void recarregar())
      // Também dispara quando o canal reconecta.
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void recarregar()
      })

    // O celular derruba a conexão em segundo plano.
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') void recarregar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('online', aoVoltar)
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('online', aoVoltar)
      void cliente.removeChannel(canal)
    }
  }, [cliente, listaId, recarregar])

  // As fotos são pesadas: busca só ao abrir e quando muda quem está na lista, não a cada aviso.
  const idsDosParticipantes = dados?.participantes.map((p) => p.id).join()
  useEffect(() => {
    if (typeof cliente === 'string' || !idsDosParticipantes) return
    void cliente
      .from('participantes')
      .select('id, foto')
      .not('foto', 'is', null)
      .then(({ data }) => {
        if (data) setFotos(Object.fromEntries(data.map((p) => [p.id, p.foto])))
      })
  }, [cliente, idsDosParticipantes])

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

  const { lista, itens, pagamentos } = dados
  const participantes = dados.participantes.map((p) => ({ ...p, foto: fotos[p.id] }))
  if (!lista) return <Aviso>Link inválido. Peça o link no grupo.</Aviso>

  const eu = participantes.find((p) => p.id === euId)

  function escolher(participante: Participante) {
    salvarIdentidade(listaId, participante.id)
    setEuId(participante.id)
    setTrocando(false)
  }

  /** Mostra a mudança na hora, antes de o servidor responder. */
  function mudarItemNaTela(id: string, campos: Partial<Item>) {
    ultimaBusca.current++ // descarta buscas em andamento, que trariam o valor antigo
    setDados((d) => d && { ...d, itens: d.itens.map((i) => (i.id === id ? { ...i, ...campos } : i)) })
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

  const comuns = { cliente, listaId, participantes, recarregar }

  return (
    <>
      <header className="topo">
        <h1>{lista.nome}</h1>
        <button className="trocar" onClick={() => setTrocando(true)} aria-label={`Você é ${eu.nome}. Trocar`}>
          <span>{eu.nome}</span>
          <Avatar id={eu.id} participantes={participantes} />
        </button>
      </header>
      {falhou && (
        <p className="sem-conexao" role="status">
          Sem conexão. A lista pode estar desatualizada.
        </p>
      )}
      <main className="com-abas">
        {aba === 'Lista' && (
          <TelaLista {...comuns} itens={itens.filter((i) => !i.para_levar)} mudarNaTela={mudarItemNaTela} />
        )}
        {aba === 'Levar' && (
          <TelaLista {...comuns} paraLevar itens={itens.filter((i) => i.para_levar)} mudarNaTela={mudarItemNaTela} />
        )}
        {aba === 'Pagamentos' && <TelaPagamentos {...comuns} pagamentos={pagamentos} euId={eu.id} />}
        {aba === 'Acerto' && (
          <TelaAcerto nomeDaLista={lista.nome} participantes={participantes} pagamentos={pagamentos} />
        )}
      </main>
      <nav className="abas">
        {ABAS.map(({ nome, icone }) => (
          <button
            key={nome}
            aria-current={nome === aba ? 'page' : undefined}
            onClick={() => {
              setAba(nome)
              window.scrollTo(0, 0)
            }}
          >
            <Icone nome={icone} />
            {nome}
          </button>
        ))}
      </nav>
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
