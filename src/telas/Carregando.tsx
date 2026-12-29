import { useEffect, useState } from 'react'

const BOJO = 'M-17 0 L-13 62 Q-12 79 0 80 Q12 79 13 62 L17 0 Z'
const BOLHAS = [
  { x: -6, r: 1.8, atraso: 0 },
  { x: 2, r: 2.4, atraso: 0.5 },
  { x: 7, r: 1.6, atraso: 0.9 },
  { x: -2, r: 1.4, atraso: 1.3 },
]

/** Duas taças brindando, que enchem conforme `progresso` (0 a 1). */
export function Carregando({ progresso }: { progresso: number }) {
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    const espera = setTimeout(() => setDemorando(true), 6000)
    return () => clearTimeout(espera)
  }, [])

  return (
    <main className="carregando">
      <svg viewBox="0 0 200 180" aria-hidden="true">
        <clipPath id="bojo">
          <path d={BOJO} />
        </clipPath>
        <Taca lado="esquerda" progresso={progresso} />
        <Taca lado="direita" progresso={progresso} />
        <path className="faiscas" d="M100 26V8M88 30L76 17M112 30L124 17M82 40L66 36M118 40L134 36" />
      </svg>
      <p role="status">{demorando ? 'Está demorando mais que o normal…' : 'Abrindo a lista…'}</p>
      <div
        className="taca"
        role="progressbar"
        aria-label="Carregando"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progresso * 100)}
      >
        <div style={{ width: `${8 + progresso * 92}%` }} />
      </div>
      {demorando && (
        <button className="botao dourado" onClick={() => location.reload()}>
          Recarregar
        </button>
      )}
    </main>
  )
}

function Taca({ lado, progresso }: { lado: 'esquerda' | 'direita'; progresso: number }) {
  // Vazia em 72, cheia em 14 (a borda fica em 0).
  const nivel = 72 - progresso * 58
  return (
    <g transform={`translate(${lado === 'esquerda' ? 66 : 134} 42)`}>
      <g className={`brinde ${lado}`}>
        <g clipPath="url(#bojo)">
          <path className="vidro" d={BOJO} />
          <g className="bebida" style={{ transform: `translateY(${nivel}px)` }}>
            <rect x="-20" width="40" height="90" />
            {BOLHAS.map((b) => (
              <circle key={b.x} cx={b.x} cy={60} r={b.r} style={{ animationDelay: `${b.atraso}s` }} />
            ))}
          </g>
        </g>
        <path className="contorno" d={`${BOJO} M0 80V122M-16 124H16`} />
      </g>
    </g>
  )
}
