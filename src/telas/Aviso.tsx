import type { ReactNode } from 'react'

export function Aviso({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <main className="aviso">
      <p>{children}</p>
      {acao}
    </main>
  )
}
