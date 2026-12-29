'use client'

import { MAX_LEVEL } from '@/data/levels'
import { RARITIES, type RarityId } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { CLASSES } from '@/data/classes'
import { COLLECTION } from '@/i18n/collection'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { knownOf } from '@/state/items'
import { ClassBadge } from './class-icon'
import { PartArt } from './robot-art'

const BAND: Readonly<Record<RarityId | 'peca', string>> = {
  comum: 'bg-comum',
  raro: 'bg-raro',
  epico: 'bg-epico',
  lendario: 'bg-lendario',
  peca: 'bg-peca',
}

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
  readonly item: Pick<Item, 'kind' | 'ref' | 'level'> & Partial<Pick<Item, 'busy' | 'bound'>>
  /** Quantos iguais este cartão representa. */
  readonly count?: number
  readonly note?: string
}

/** Cartão de piloto ou peça. Pilotos aparecem pelo poder: o jogo não usa imagens dos personagens. */
export function ItemFace({ item, count = 1, note }: ItemFaceProps) {
  const { t } = useLang()
  const known = knownOf(item)
  if (!known) return null
  const pilot = known.kind === 'piloto' ? known.pilot : null
  const label = note ?? (item.busy === 'robo' ? t(COLLECTION.inRobot) : item.busy === 'leilao' ? t(COLLECTION.inAuction) : null)
  return (
    <span className="flex h-full w-full flex-col overflow-hidden rounded-xl border-3 border-night bg-panel text-left shadow-block">
      <span className={`flex items-center justify-between gap-1 px-2 py-0.5 text-sm font-bold text-ink ${BAND[pilot ? pilot.rarity : 'peca']}`}>
        <span className="truncate">{pilot ? t(RARITIES[pilot.rarity].label) : known.kind === 'peca' && t(SLOT_LABELS[known.slot])}</span>
        {count > 1 && <span className="tabular-nums">×{count}</span>}
      </span>
      <span className="halftone relative flex aspect-[5/4] w-full items-center justify-center text-ink">
        {pilot && <ClassBadge id={pilot.classId} className="h-3/4 w-auto" />}
        {known.kind === 'peca' && <PartArt set={known.set} slot={known.slot} className="max-h-full w-auto p-1.5" />}
        {label && <span className="absolute inset-x-1 bottom-1 truncate rounded bg-ink px-1.5 text-center text-sm font-bold text-white">{label}</span>}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-2">
        <span className="leading-tight font-bold">{pilot ? pilot.name : known.kind === 'peca' && t(SETS[known.set].label)}</span>
        <span className="text-sm leading-tight text-soft">
          {pilot ? `${t(CLASSES[pilot.classId].label)}, ${pilot.animeLabel}` : known.kind === 'peca' && t(SETS[known.set].bonusText)}
        </span>
        <span className="mt-auto pt-1">
          <LevelPips level={item.level} />
        </span>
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
