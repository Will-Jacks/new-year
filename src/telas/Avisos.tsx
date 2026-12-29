import type { SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BotaoApagar } from '../componentes/BotaoApagar'
import { useDesfazer } from '../componentes/Desfazer'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { apagarLinha } from '../lib/apagar'
import { gravar } from '../lib/gravar'
import type { Aviso } from '../lib/tipos'

type Props = { cliente: SupabaseClient; listaId: string; avisos: Aviso[]; recarregar: () => Promise<void> }

/** Quadro de avisos que passa sozinho até alguém tocar nele. */
export function Avisos({ cliente, listaId, avisos, recarregar }: Props) {
  const trilho = useRef<HTMLUListElement>(null)
  const [atual, setAtual] = useState(0)
  const [parado, setParado] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  // 'novo', o id do aviso em edição, ou null com o painel fechado.
  const [aberto, setAberto] = useState<string | null>(null)
  const editando = avisos.find((a) => a.id === aberto)

  function irPara(indice: number) {
    const el = trilho.current
    el?.scrollTo({ left: indice * el.clientWidth, behavior: 'smooth' })
  }

  const quantos = avisos.length
  const tamanho = avisos[atual]?.texto.length ?? 0
  useEffect(() => {
    if (parado || aberto || quantos < 2) return
    // Textos maiores ficam mais tempo na tela.
    const espera = setTimeout(() => irPara((atual + 1) % quantos), Math.max(5000, tamanho * 65))
    return () => clearTimeout(espera)
  }, [parado, aberto, quantos, atual, tamanho])

  return (
    <section className="avisos" aria-label="Avisos">
      <header>
        <Icone nome="aviso" />
        <h2>Avisos</h2>
        <button className="botao-texto" onClick={() => setAberto('novo')}>
          <Icone nome="mais" />
          Novo aviso
        </button>
      </header>

      {quantos === 0 ? (
        <p>Nenhum aviso ainda. Escreva aqui o que o grupo precisa saber.</p>
      ) : (
        <ul
          ref={trilho}
          onPointerDown={() => setParado(true)}
          onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {avisos.map((aviso) => (
            <li key={aviso.id}>
              <div>
                {aviso.titulo && <strong>{aviso.titulo}</strong>}
                <p>{aviso.texto}</p>
              </div>
              <button
                className="botao-icone"
                onClick={() => setAberto(aviso.id)}
                aria-label={`Editar aviso ${aviso.titulo || aviso.texto}`}
              >
                <Icone nome="editar" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {quantos > 1 && (
        <div className="pontos">
          {avisos.map((aviso, i) => (
            <button
              key={aviso.id}
              aria-label={`Aviso ${i + 1} de ${quantos}`}
              aria-current={i === atual || undefined}
              onClick={() => {
                setParado(true)
                irPara(i)
              }}
            />
          ))}
        </div>
      )}

      {(aberto === 'novo' || editando) && (
        <FormularioAviso
          key={aberto}
          cliente={cliente}
          listaId={listaId}
          aviso={editando}
          aoTerminar={() => {
            setAberto(null)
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
  listaId: string
  aviso: Aviso | undefined
  aoTerminar: () => void
  aoCancelar: () => void
}

function FormularioAviso({ cliente, listaId, aviso, aoTerminar, aoCancelar }: FormularioProps) {
  const [original] = useState(aviso)
  const [titulo, setTitulo] = useState(aviso?.titulo ?? '')
  const [texto, setTexto] = useState(aviso?.texto ?? '')
  const [erro, setErro] = useState('')
  const oferecerDesfazer = useDesfazer()
  const [salvando, setSalvando] = useState(false)

  async function apagar() {
    setSalvando(true)
    const resultado = await apagarLinha(cliente, 'avisos', original!.id)
    setSalvando(false)
    if (resultado.falha !== null) {
      setErro(resultado.falha)
      return
    }
    oferecerDesfazer('Aviso apagado', resultado.restaurar)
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
    const novo = { titulo: titulo.trim(), texto: texto.trim() }
    if (!novo.texto) {
      setErro('Escreva o aviso.')
      return
    }
    const tabela = cliente.from('avisos')
    if (!original) {
      void executar(tabela.insert({ lista_id: listaId, ...novo }).select('id'))
      return
    }
    // Só o que mudou, para não sobrescrever a edição de outra pessoa.
    const campos: Partial<Aviso> = {}
    if (novo.titulo !== original.titulo) campos.titulo = novo.titulo
    if (novo.texto !== original.texto) campos.texto = novo.texto
    if (Object.keys(campos).length === 0) aoCancelar()
    else void executar(tabela.update(campos).eq('id', original.id).select('id'))
  }

  return (
    <Painel titulo={original ? 'Editar aviso' : 'Novo aviso'} aoFechar={aoCancelar}>
      <form className="formulario" onSubmit={salvar} noValidate>
        <label>
          Título (opcional)
          <input
            placeholder="Ex.: Ventiladores"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={40}
            autoComplete="off"
          />
        </label>
        <label>
          Aviso
          <textarea rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={400} />
        </label>
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="botao" disabled={salvando}>
          {original ? 'Salvar' : 'Adicionar aviso'}
        </button>
        <button type="button" className="botao-texto" onClick={aoCancelar}>
          Cancelar
        </button>
        {original && <BotaoApagar pergunta="Apagar este aviso?" desativado={salvando} aoApagar={() => void apagar()} />}
      </form>
    </Painel>
  )
}
