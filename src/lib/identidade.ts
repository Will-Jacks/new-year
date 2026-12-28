// Quem está usando este aparelho, separado por lista.
const chave = (listaId: string) => `participante:${listaId}`

export function lerIdentidade(listaId: string): string | null {
  try {
    return localStorage.getItem(chave(listaId))
  } catch {
    return null
  }
}

export function salvarIdentidade(listaId: string, participanteId: string) {
  try {
    localStorage.setItem(chave(listaId), participanteId)
  } catch {
    // Navegador sem localStorage: a escolha vale só até fechar a página.
  }
}
