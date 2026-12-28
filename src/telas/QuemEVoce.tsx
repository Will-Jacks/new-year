import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import type { Lista, Participante } from '../lib/tipos'

const NOME_REPETIDO = '23505' // unique_violation no Postgres

type Props = {
  cliente: SupabaseClient
  lista: Lista
  participantes: Participante[]
  euId: string | undefined
  aoEscolher: (participante: Participante) => void
  recarregar: () => Promise<void>
}

export function QuemEVoce({ cliente, lista, participantes, euId, aoEscolher, recarregar }: Props) {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function adicionar(evento: FormEvent) {
    evento.preventDefault()
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) {
      setErro('Escreva seu nome.')
      return
    }
    setErro('')
    setSalvando(true)
    const { data, error } = await cliente
      .from('participantes')
      .insert({ lista_id: lista.id, nome: nomeLimpo })
      .select('id, nome')
      .single()

    if (error) {
      const repetido = error.code === NOME_REPETIDO
      setErro(
        repetido
          ? `“${nomeLimpo}” já está na lista. Se for você, toque no nome acima. Se não, use outro nome.`
          : 'Não deu para salvar o nome. Confira sua internet e tente de novo.',
      )
      if (repetido) await recarregar()
      setSalvando(false)
      return
    }
    await recarregar()
    aoEscolher(data)
  }

  return (
    <>
      <header className="topo">
        <p>{lista.nome}</p>
        <h1>Quem é você?</h1>
      </header>
      <main className="conteudo">
        {participantes.length > 0 && (
          <ul className="etiquetas">
            {participantes.map((p) => (
              <li key={p.id}>
                <button
                  className="etiqueta"
                  aria-current={p.id === euId || undefined}
                  onClick={() => aoEscolher(p)}
                >
                  <span>{p.nome}</span>
                  {p.id === euId && <small>É você agora</small>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="novo-nome" onSubmit={adicionar} noValidate>
          <label htmlFor="nome">
            {participantes.length > 0 ? 'Não achou seu nome?' : 'Ninguém entrou ainda. Comece por você.'}
          </label>
          <div className="linha">
            <input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              maxLength={40}
              autoComplete="given-name"
              autoCapitalize="words"
              aria-describedby="nome-ajuda"
              aria-invalid={erro ? true : undefined}
            />
            <button className="botao" disabled={salvando}>
              {salvando ? 'Entrando…' : 'Entrar'}
            </button>
          </div>
          <p className="erro" role="alert">
            {erro}
          </p>
          <p id="nome-ajuda" className="ajuda">
            Cada nome cadastrado entra na divisão dos custos. Cadastre-se só uma vez.
          </p>
        </form>
      </main>
    </>
  )
}
