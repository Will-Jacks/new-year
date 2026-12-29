import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Restaurar = () => Promise<string | null>
type Oferecer = (texto: string, restaurar: Restaurar) => void

const DURACAO = 10_000
const Contexto = createContext<Oferecer>(() => {})

/** Devolve a função que mostra "Desfazer" depois de apagar algo. */
export const useDesfazer = () => useContext(Contexto)

export function ComDesfazer({ recarregar, children }: { recarregar: () => Promise<void>; children: ReactNode }) {
  const [oferta, setOferta] = useState<{ texto: string; restaurar: Restaurar } | null>(null)
  const [restaurando, setRestaurando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!oferta || restaurando) return
    const espera = setTimeout(() => setOferta(null), DURACAO)
    return () => clearTimeout(espera)
  }, [oferta, restaurando])

  async function desfazer() {
    if (!oferta) return
    setRestaurando(true)
    const falha = await oferta.restaurar()
    setRestaurando(false)
    setErro(falha ?? '')
    if (falha) return
    setOferta(null)
    void recarregar()
  }

  return (
    <Contexto
      value={(texto, restaurar) => {
        setErro('')
        setOferta({ texto, restaurar })
      }}
    >
      {children}
      {oferta && (
        <div className="faixa desfazer" role="status">
          <span>{erro || oferta.texto}</span>
          <button disabled={restaurando} onClick={() => void desfazer()}>
            Desfazer
          </button>
        </div>
      )}
    </Contexto>
  )
}
