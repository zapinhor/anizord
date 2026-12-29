import type { EditionId } from '@/data/editions'
import { CREAM, INK } from '@/render/palette'

const DIAMONDS = [0, 1, 2, 3].flatMap((column) => [0, 1, 2, 3, 4].map((row) => ({ x: column * 30, y: row * 30 })))

interface Suit {
  readonly back: string
  readonly gem: string
  readonly hat: string
  readonly cap: string
  readonly mask: string
  readonly shade: string
  readonly band: string
  readonly eyes: string
}

const SUITS: Readonly<Record<EditionId | 'comum', Suit>> = {
  comum: { back: '#0E9F95', gem: '#0B8179', hat: '#FF93D2', cap: '#FFC01C', mask: CREAM, shade: '#D9BFA6', band: '#FF5924', eyes: '#53FFDF' },
  aurora: { back: '#6A45C8', gem: '#5A35B0', hat: '#4FE3B0', cap: '#FFB0EC', mask: '#FFFFFF', shade: '#BFE9F5', band: '#5BC8FF', eyes: '#4FE3B0' },
  blindada: { back: '#5B6B85', gem: '#4A5870', hat: '#A9BDD6', cap: '#F4FAFF', mask: '#DCE5F0', shade: '#8EA2BD', band: '#2B3547', eyes: '#5BC8FF' },
  magma: { back: '#8E1B12', gem: '#6E120E', hat: '#FF7A1F', cap: '#FFC01C', mask: '#5A2B2E', shade: '#3A1B22', band: '#FF5924', eyes: '#FFE06A' },
  eclipse: { back: '#2A1550', gem: '#1C0F38', hat: '#C45CFF', cap: '#FF93D2', mask: '#150A28', shade: '#0B0616', band: '#7A3FD0', eyes: '#FFD9F4' },
}

/** Carta coringa: máscara de robô com chapéu de bobo da corte. A de cada especial tem as cores dela. */
export function JokerArt({ edition = null, className = '' }: { edition?: EditionId | null; className?: string }) {
  const suit = SUITS[edition ?? 'comum']
  return (
    <svg viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className} style={{ background: suit.back }} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-5-5h100v130H-5z" fill={suit.back} stroke="none" />
      {DIAMONDS.map(({ x, y }) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 15}l15 15-15 15-15-15z`} fill={suit.gem} stroke="none" />
      ))}
      <path d="M27 48C10 44 6 30 12 20c5 6 10 9 17 9 2-9 8-15 16-19 8 4 14 10 16 19 7 0 12-3 17-9 6 10 2 24-15 28z" fill={suit.hat} />
      <path d="M45 10c8 4 14 10 16 19 7 0 12-3 17-9 6 10 2 24-15 28H45z" fill={suit.cap} />
      <circle cx="12" cy="19" r="5" fill={CREAM} />
      <circle cx="45" cy="10" r="5" fill={CREAM} />
      <circle cx="78" cy="19" r="5" fill={CREAM} />
      <path d="M25 48h40v24L45 98 25 72z" fill={suit.mask} />
      <path d="M25 48h20v50L25 72z" fill={suit.shade} />
      <path d="M22 44h46v9H22z" fill={suit.band} />
      <path d="M31 62l10 5-2 6-9-3zM59 62l-10 5 2 6 9-3z" fill={suit.eyes} />
      <path d="M35 80q10 8 20 0" fill="none" stroke={edition === 'magma' || edition === 'eclipse' ? suit.eyes : INK} />
      <path d="M40 82v4M45 83.5v4M50 82v4" strokeWidth="2.5" stroke={edition === 'magma' || edition === 'eclipse' ? suit.eyes : INK} />
    </svg>
  )
}
