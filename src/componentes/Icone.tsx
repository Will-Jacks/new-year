const DESENHOS = {
  lista: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  levar: 'M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M9 11v5M15 11v5',
  pagamentos: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  acerto: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  mais: 'M12 5v14M5 12h14',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  seta: 'M5 12h14M13 6l6 6-6 6',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-4 3-6 7-6s7 2 7 6',
  certo: 'M5 12.5l4.5 4.5L19 7.5',
  ceia: 'M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8.5 20h7M8.5 7h7',
  cafe: 'M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.500a2.5 2.5 0 0 1 0 5H16M8.5 4v2.500M12.5 4v2.5',
  almoco:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.400M17.6 17.600L19 19M19 5l-1.4 1.400M6.4 17.600L5 19',
  jantar: 'M20 14.500A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.500z',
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
