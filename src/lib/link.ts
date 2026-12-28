const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** Lê o código da lista em `https://<app>/#<id-da-lista>`. Retorna null se não for um UUID. */
export function lerCodigoDoLink(): string | null {
  // Minúsculas porque o banco compara o código como texto.
  const codigo = location.hash.slice(1).trim().toLowerCase()
  return UUID.test(codigo) ? codigo : null
}
