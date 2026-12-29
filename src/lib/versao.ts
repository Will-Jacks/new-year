import { useEffect, useState } from 'react'

const INTERVALO = 2 * 60 * 1000
const CHAVE = 'versao-tentada'

/** Arquivos com hash no nome, que mudam a cada publicação. */
const arquivosEm = (html: string): string[] => html.match(/\/assets\/[^"]+/g) ?? []
const arquivosAbertos = arquivosEm(document.head.innerHTML)

async function buscarVersaoNova(): Promise<string | null> {
  try {
    const resposta = await fetch('/', { cache: 'no-store' })
    if (!resposta.ok) return null
    const publicados = arquivosEm(await resposta.text())
    return publicados.some((a) => !arquivosAbertos.includes(a)) ? publicados.join() : null
  } catch {
    return null
  }
}

/** Alguém está no meio de alguma coisa que recarregar perderia. */
function estaEditando(): boolean {
  if (document.querySelector('dialog[open], .desfazer')) return true
  const campos = document.querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]), textarea')
  return [...campos].some((c) => c.value !== '')
}

/**
 * Ao abrir ou voltar ao app com uma versão antiga, recarrega sozinho. Com o app em uso,
 * ou se recarregar não resolveu, devolve true para mostrar o aviso.
 */
export function useVersaoNova(): boolean {
  const [temNova, setTemNova] = useState(false)

  useEffect(() => {
    if (arquivosAbertos.length === 0) return // servidor de desenvolvimento

    async function conferir(podeRecarregar: boolean) {
      const nova = await buscarVersaoNova()
      if (!nova) return
      // Uma tentativa por versão, para nunca ficar recarregando sem parar.
      if (podeRecarregar && !estaEditando() && lerTentada() !== nova && guardarTentada(nova)) location.reload()
      else setTemNova(true)
    }

    const aoVoltar = () => {
      if (document.visibilityState === 'visible') void conferir(true)
    }
    const relogio = setInterval(() => {
      if (document.visibilityState === 'visible') void conferir(false)
    }, INTERVALO)
    aoVoltar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])

  return temNova
}

function lerTentada(): string | null {
  try {
    return sessionStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

/** false se não der para guardar: sem isso, não é seguro recarregar sozinho. */
function guardarTentada(versao: string): boolean {
  try {
    sessionStorage.setItem(CHAVE, versao)
    return true
  } catch {
    return false
  }
}
