'use client'

import { COLLECTION } from '@/i18n/collection'
import { POST } from '@/i18n/places'
import { CARD, GIGS } from '@/i18n/systems'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { knownOf } from '@/state/items'
import { CardShell, type Faced } from './card-shell'
import { TILT } from './tilt'

const BUSY = { robo: COLLECTION.inRobot, leilao: COLLECTION.inAuction, bico: GIGS.busy, posto: POST.busy } as const

interface ItemFaceProps {
  readonly item: Faced & Partial<Pick<Item, 'busy' | 'locked'>>
  /** Quantos iguais este cartão representa. */
  readonly count?: number
  readonly note?: string
}

/** A carta com os avisos da coleção: quantas iguais, trava e onde ela está. */
export function ItemFace({ item, count = 1, note }: ItemFaceProps) {
  const { t } = useLang()
  const known = knownOf(item)
  if (!known) return null
  const label = note ?? (item.busy ? t(BUSY[item.busy]) : null)
  return (
    <CardShell item={item} known={known}>
      <span className="absolute top-[24%] right-[6%] flex flex-col items-end gap-1">
        {count > 1 && <span className="min-w-8 rounded-full border-3 border-ink bg-energy px-1.5 text-center text-base leading-snug font-bold text-ink tabular-nums">×{count}</span>}
        {item.locked && (
          <svg viewBox="0 0 24 24" role="img" aria-label={t(CARD.locked)} className="size-7 rounded-md bg-ink p-1 text-gold" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
            <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        )}
      </span>
      {label && <span className="absolute inset-x-[9%] bottom-[26%] truncate rounded bg-ink px-1.5 text-center text-sm font-bold text-white">{label}</span>}
    </CardShell>
  )
}

interface ItemCardProps extends ItemFaceProps {
  readonly onClick: () => void
  readonly selected?: boolean
  readonly disabled?: boolean
}

export function ItemCard({ onClick, selected, disabled, ...face }: ItemCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      {...TILT}
      className={`tilt relative block w-full cursor-pointer rounded-xl disabled:cursor-not-allowed disabled:opacity-35 ${
        selected ? 'outline-4 outline-offset-6 outline-energy' : ''
      }`}
    >
      <ItemFace {...face} />
      <span aria-hidden="true" className="tilt-shine pointer-events-none absolute inset-x-[6%] inset-y-[4%] rounded-lg" />
    </button>
  )
}

/** Grade que cabe 2 cartas em 360 px e cresce com a tela. A folga deixa os enfeites da moldura respirarem. */
export const ITEM_GRID = 'grid grid-cols-2 gap-x-5 gap-y-6 p-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'
