import type { SupabaseClient } from '@supabase/supabase-js'
import { gravar } from './gravar'

type Resultado = { falha: string } | { falha: null; restaurar: () => Promise<string | null> }

/** Apaga uma linha e devolve como colocá-la de volta, igual e no mesmo lugar. */
export async function apagarLinha(
  cliente: SupabaseClient,
  tabela: 'itens' | 'pagamentos' | 'avisos',
  id: string,
): Promise<Resultado> {
  const consulta = await cliente.from(tabela).delete().eq('id', id).select('*')
  const falha = await gravar(Promise.resolve(consulta))
  if (falha) return { falha }
  const linha = consulta.data![0]
  return { falha: null, restaurar: () => gravar(cliente.from(tabela).insert(linha).select('id')) }
}
