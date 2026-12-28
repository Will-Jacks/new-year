import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** `listaId` já deve ter sido validado como UUID. As políticas RLS leem o cabeçalho x-lista-id. */
export function criarCliente(listaId: string): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL
  const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !chave) {
    throw new Error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. Veja o README.')
  }
  // Aceita também o endereço do painel, que é fácil de copiar por engano.
  const api = url.replace(/^https:\/\/supabase\.com\/dashboard\/project\/([a-z0-9]+).*$/, 'https://$1.supabase.co')
  return createClient(api, chave, {
    global: { headers: { 'x-lista-id': listaId } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
