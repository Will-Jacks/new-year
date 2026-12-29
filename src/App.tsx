import { useEffect, useState } from 'react'
import { lerCodigoDoLink } from './lib/link'
import { useVersaoNova } from './lib/versao'
import { ListaAberta } from './ListaAberta'
import { Aviso } from './telas/Aviso'

export function App() {
  const [codigo, setCodigo] = useState(lerCodigoDoLink)
  const temVersaoNova = useVersaoNova()

  useEffect(() => {
    const aoMudar = () => setCodigo(lerCodigoDoLink())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  if (!codigo) return <Aviso>Link inválido. Peça o link no grupo.</Aviso>
  return (
    <>
      <ListaAberta key={codigo} listaId={codigo} />
      {temVersaoNova && (
        <div className="faixa versao-nova" role="status">
          <span>Saiu uma versão nova</span>
          <button onClick={() => location.reload()}>Atualizar</button>
        </div>
      )}
    </>
  )
}
