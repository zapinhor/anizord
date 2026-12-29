import { CREAM, INK } from '@/render/palette'

const DIAMONDS = [0, 1, 2, 3].flatMap((column) => [0, 1, 2, 3, 4].map((row) => ({ x: column * 30, y: row * 30 })))

/** Carta coringa: máscara de robô com chapéu de bobo da corte. */
export function JokerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-5-5h100v130H-5z" fill="#0E9F95" stroke="none" />
      {DIAMONDS.map(({ x, y }) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 15}l15 15-15 15-15-15z`} fill="#0B8179" stroke="none" />
      ))}
      <path d="M27 48C10 44 6 30 12 20c5 6 10 9 17 9 2-9 8-15 16-19 8 4 14 10 16 19 7 0 12-3 17-9 6 10 2 24-15 28z" fill="#FF93D2" />
      <path d="M45 10c8 4 14 10 16 19 7 0 12-3 17-9 6 10 2 24-15 28H45z" fill="#FFC01C" />
      <circle cx="12" cy="19" r="5" fill={CREAM} />
      <circle cx="45" cy="10" r="5" fill={CREAM} />
      <circle cx="78" cy="19" r="5" fill={CREAM} />
      <path d="M25 48h40v24L45 98 25 72z" fill={CREAM} />
      <path d="M25 48h20v50L25 72z" fill="#D9BFA6" />
      <path d="M22 44h46v9H22z" fill="#FF5924" />
      <path d="M31 62l10 5-2 6-9-3zM59 62l-10 5 2 6 9-3z" fill="#53FFDF" />
      <path d="M35 80q10 8 20 0" fill="none" />
      <path d="M40 82v4M45 83.5v4M50 82v4" strokeWidth="2.5" />
    </svg>
  )
}
