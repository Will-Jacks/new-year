type Resposta = { data: { id: string }[] | null; error: unknown }

/** Espera uma gravação feita com `.select('id')`. Devolve a mensagem de erro, ou null se deu certo. */
export async function gravar(consulta: PromiseLike<Resposta>): Promise<string | null> {
  const { data, error } = await consulta
  if (error) {
    console.error(error)
    return 'Não deu para salvar. Confira sua internet e tente de novo.'
  }
  // Nenhuma linha alterada: outra pessoa apagou enquanto isso.
  if (!data?.length) return 'Não deu para salvar: outra pessoa já apagou isso.'
  return null
}
