import { useState } from 'react'

/** Pede confirmação no próprio botão antes de apagar. */
export function BotaoApagar({
  pergunta,
  desativado,
  aoApagar,
}: {
  pergunta: string
  desativado: boolean
  aoApagar: () => void
}) {
  const [confirmando, setConfirmando] = useState(false)

  if (!confirmando) {
    return (
      <button type="button" className="botao-texto perigo" onClick={() => setConfirmando(true)}>
        Apagar
      </button>
    )
  }
  return (
    <div className="confirmar" role="alert">
      <p>{pergunta}</p>
      <button type="button" className="botao vermelho" disabled={desativado} onClick={aoApagar}>
        Sim, apagar
      </button>
      <button type="button" className="botao-texto" onClick={() => setConfirmando(false)}>
        Não
      </button>
    </div>
  )
}
