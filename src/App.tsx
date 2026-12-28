import { useEffect, useState } from 'react'
import { lerCodigoDoLink } from './lib/link'
import { ListaAberta } from './ListaAberta'
import { Aviso } from './telas/Aviso'

export function App() {
  const [codigo, setCodigo] = useState(lerCodigoDoLink)

  useEffect(() => {
    const aoMudar = () => setCodigo(lerCodigoDoLink())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  if (!codigo) return <Aviso>Link inválido. Peça o link no grupo.</Aviso>
  return <ListaAberta key={codigo} listaId={codigo} />
}
