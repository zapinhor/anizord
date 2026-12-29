const PATHS = {
  casa: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  chave: 'M14 4a5 5 0 0 0-5 7l-5 5 4 4 5-5a5 5 0 0 0 7-6l-3 3-3-3 3-4a5 5 0 0 0-3-1z',
  cartas: 'M4 7l9-3 6 14-9 3zM15 5h5v12',
  caixa: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  fusao: 'M5 4v5l7 5 7-5V4M12 14v7M8 18l4 3 4-3',
  coroa: 'M4 19h16M5 16L3 7l5 4 4-6 4 6 5-4-2 9z',
  alvo: 'M12 3a9 9 0 1 0 .1 0zM12 8a4 4 0 1 0 .1 0zM12 11.8v.4',
  ferramentas: 'M3 9h18v11H3zM8 9V5h8v4M12 11.5v6M9 14.5h6',
  prestigio: 'M5 11l7-7 7 7M5 16l7-7 7 7M5 21l7-7 7 7',
  punho: 'M5 10V6h3v4M8 10V5h4v5M12 10V5h4v5M16 10V7h3v7l-3 6H8l-3-5v-5h7v4',
  maleta: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16M12 12v3',
  ajuda: 'M12 3a9 9 0 1 0 .1 0zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.5',
  taca: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 15v4M8 20h8',
  troca: 'M4 8h13l-4-4M20 16H7l4 4',
  martelo: 'M10 5l6 6M7 8l6 6M12 3l7 7M9 12l-6 6 3 3 6-6M14 21h7',
  info: 'M12 3a9 9 0 1 0 .1 0zM12 11v6M12 7v.5',
  posto: 'M4 21V9l8-5 8 5v12M4 13h16M9 21v-4h6v4',
  sucata: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6',
  amigos: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  voto: 'M4 12h16v8H4zM9 12V4h6v8M8 16h8',
  sino: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4M12 5V3',
  pessoa: 'M12 4a4 4 0 1 0 .1 0zM4 21c0-5 3-8 8-8s8 3 8 8z',
  menu: 'M4 6h16M4 12h16M4 18h16',
} as const

export type IconId = keyof typeof PATHS

export function NavIcon({ id }: { id: IconId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d={PATHS[id]} />
    </svg>
  )
}
