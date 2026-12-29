const DESENHOS = {
  lista: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  levar:
    'M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M9 11v5M15 11v5',
  pagamentos: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  acerto: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  mais: 'M12 5v14M5 12h14',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  seta: 'M5 12h14M13 6l6 6-6 6',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-4 3-6 7-6s7 2 7 6',
  certo: 'M5 12.5l4.5 4.5L19 7.5',
  ceia: 'M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8.5 20h7M8.5 7h7',
  cafe: 'M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 4v2.5M12.5 4v2.5',
  almoco:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  jantar: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  cozinha: 'M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2 12h3M19 12h3M4 7h16M12 7V4',
  festa: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6L3.4 9.3l6-.7z',
  praia: 'M12 4a9 9 0 0 1 9 8H3a9 9 0 0 1 9-8zM12 2v2M12 12v9M8 21h8',
  cama: 'M3 18v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M3 16h18M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3',
  lazer: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  saude: 'M5 8h14a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1zM9 8V5h6v3M12 11v6M9 14h6',
  aviso: 'M4 10v4h3l8 4V6L7 10zM18.5 9.5a4 4 0 0 1 0 5M7 14l1.5 5h2',
  outros: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
  copiar: 'M9 9h10v11H9zM15 9V4H5v11h4',
}

export function Icone({ nome }: { nome: keyof typeof DESENHOS }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  )
}
