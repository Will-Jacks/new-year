/** Tira a pontuação de celular, CPF e CNPJ: "(84) 90000-0000" → "84900000000". Outras chaves não mudam. */
export function chaveParaCopiar(chave: string): string {
  return /^[\d\s().+/-]+$/.test(chave) ? chave.replace(/[\s()./-]/g, '') : chave
}
