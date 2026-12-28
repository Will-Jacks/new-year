const MAXIMO = 2_147_483_647 // limite do integer no Postgres

/** Lê "1.234,56", "1234,56" ou "1234" e devolve centavos. Retorna null se não entender. */
export function lerCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, '')
  const partes = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo)
  if (!partes) return null
  const reais = Number(partes[1].replaceAll('.', ''))
  const centavos = Number((partes[2] ?? '').padEnd(2, '0'))
  const total = reais * 100 + centavos
  return total > 0 && total <= MAXIMO ? total : null
}

/** 123456 → "1.234,56" */
export function formatarValor(centavos: number): string {
  const digitos = String(Math.abs(centavos)).padStart(3, '0')
  const reais = digitos.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, '.')
  return `${centavos < 0 ? '-' : ''}${reais},${digitos.slice(-2)}`
}

/** 123456 → "R$ 1.234,56" */
export function formatarReais(centavos: number): string {
  return `${centavos < 0 ? '-' : ''}R$\u00a0${formatarValor(Math.abs(centavos))}`
}
