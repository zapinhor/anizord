'use client'

import { MAX_LEVEL } from '@/data/levels'
import { RARITIES, type RarityId } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { CLASSES } from '@/data/classes'
import { COLLECTION } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { CARD, GIGS } from '@/i18n/systems'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { knownOf } from '@/state/items'
import { JokerArt } from './joker-art'
import { PilotPhoto } from './pilot-photo'
import { PartArt } from './robot-art'

const BAND: Readonly<Record<RarityId | 'peca' | 'coringa', string>> = {
  comum: 'bg-comum',
  raro: 'bg-raro',
  epico: 'bg-epico',
  lendario: 'bg-lendario',
  peca: 'bg-peca',
  coringa: 'bg-energy',
}

const BUSY = { robo: COLLECTION.inRobot, leilao: COLLECTION.inAuction, bico: GIGS.busy } as const

export function LevelPips({ level }: { level: number }) {
  const { t } = useLang()
  return (
    <span className="flex items-center gap-1">
      {Array.from({ length: MAX_LEVEL }, (_, index) => (
        <span key={index} aria-hidden="true" className={`size-2.5 rotate-45 rounded-[2px] ${index < level ? 'bg-gold' : 'bg-night'}`} />
      ))}
      <span className="sr-only">{t(UI.level, { level })}</span>
    </span>
  )
}

interface ItemFaceProps {
  readonly item: Pick<Item, 'kind' | 'ref' | 'level'> & Partial<Pick<Item, 'busy' | 'bound' | 'locked' | 'special'>>
  /** Quantos iguais este cartão representa. */
  readonly count?: number
  readonly note?: string
}

/** Cartão de piloto, com a imagem oficial, ou de peça, com o desenho do jogo. */
export function ItemFace({ item, count = 1, note }: ItemFaceProps) {
  const { t } = useLang()
  const known = knownOf(item)
  if (!known) return null
  const pilot = known.kind === 'piloto' ? known.pilot : null
  const joker = known.kind === 'coringa'
  const label = note ?? (item.busy ? t(BUSY[item.busy]) : null)
  return (
    <span className="flex h-full w-full flex-col overflow-hidden rounded-xl border-3 border-night bg-panel text-left shadow-block">
      <span className={`flex items-center justify-between gap-1 px-2 py-0.5 text-sm font-bold text-ink ${BAND[known.kind === 'piloto' ? known.pilot.rarity : known.kind]}`}>
        <span className="truncate">{pilot ? t(RARITIES[pilot.rarity].label) : known.kind === 'peca' ? t(SLOT_LABELS[known.slot]) : t(PACKS.joker)}</span>
        {count > 1 && <span className="tabular-nums">×{count}</span>}
      </span>
      <span className={`halftone relative flex w-full items-center justify-center text-ink ${pilot || joker ? 'aspect-[3/4]' : 'aspect-square'}`}>
        {pilot && <PilotPhoto pilot={pilot} className="absolute inset-0 size-full" />}
        {known.kind === 'peca' && <PartArt set={known.set} slot={known.slot} className="max-h-full w-auto p-1.5" />}
        {joker && <JokerArt className="absolute inset-0 size-full" />}
        {item.special && <span aria-hidden="true" className="foil absolute inset-0" />}
        {item.special && <span className="absolute top-1 left-1 rounded-md border-2 border-ink bg-energy px-1.5 text-sm leading-snug font-bold">{t(PACKS.special)}</span>}
        {item.locked && (
          <svg viewBox="0 0 24 24" role="img" aria-label={t(CARD.locked)} className="absolute top-1 right-1 size-7 rounded-md bg-ink p-1 text-gold" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
            <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        )}
        {label && <span className="absolute inset-x-1 bottom-1 truncate rounded bg-ink px-1.5 text-center text-sm font-bold text-white">{label}</span>}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-2">
        <span className="leading-tight font-bold">{pilot ? pilot.name : known.kind === 'peca' ? t(SETS[known.set].label) : t(PACKS.joker)}</span>
        <span className="text-sm leading-tight text-soft">
          {pilot ? `${t(CLASSES[pilot.classId].label)}, ${pilot.animeLabel}` : known.kind === 'peca' ? t(SETS[known.set].bonusText) : t(PACKS.jokerText)}
        </span>
        {!joker && (
          <span className="mt-auto pt-1">
            <LevelPips level={item.level} />
          </span>
        )}
      </span>
    </span>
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
      className={`h-full w-full cursor-pointer rounded-xl transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 ${
        selected ? 'outline-3 outline-offset-2 outline-energy' : ''
      }`}
    >
      <ItemFace {...face} />
    </button>
  )
}

/** Grade que cabe 2 cartões em 360 px e cresce com a tela. */
export const ITEM_GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]'
