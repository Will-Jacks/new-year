import { useEffect, useRef, type ReactNode } from 'react'

/** Janela por cima da tela. Fecha com Esc ou pelo botão Cancelar de quem usa. */
export function Painel({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="painel"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
    >
      <h2>{titulo}</h2>
      {children}
    </dialog>
  )
}
