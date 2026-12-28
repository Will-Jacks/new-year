import type { Participante } from '../lib/tipos'

const CORES = ['#f4b942', '#ff8f7a', '#8fc7ff', '#c9a7f5', '#7fd6a8', '#ffb3d1', '#d6dc6a', '#7fd8d8']

/** Inicial da pessoa, com uma cor fixa pela ordem de cadastro. */
export function Avatar({ id, participantes }: { id: string; participantes: Participante[] }) {
  const indice = participantes.findIndex((p) => p.id === id)
  const inicial = [...(participantes[indice]?.nome ?? '?')][0].toUpperCase()
  return (
    <span className="avatar" style={{ background: CORES[Math.max(indice, 0) % CORES.length] }} aria-hidden="true">
      {inicial}
    </span>
  )
}
