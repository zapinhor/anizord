'use client'

import { RARITIES, type RarityId } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { SHOP } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import type { GameText } from '@/data/text'
import type { Item } from '@/net/types'
import { INK, paintOf } from '@/render/palette'
import { knownOf } from '@/state/items'
import { LevelPips } from './item-card'
import { JokerArt } from './joker-art'
import { PilotPhoto } from './pilot-photo'
import { PartArt } from './robot-art'

export const RARITY_COLORS: Readonly<Record<RarityId, string>> = { comum: '#C9BBC6', raro: '#5BB8FF', epico: '#EE7ADE', lendario: '#FFC01C' }

const JOKER_COLOR = '#53FFDF'
type Shown = Pick<Item, 'kind' | 'ref' | 'special'>

/** Peça não tem raridade: na cena ela conta como comum. */
function rarityOf(item: Shown): RarityId {
  const known = knownOf(item)
  return known?.kind === 'piloto' ? known.pilot.rarity : 'comum'
}

export const isExtra = (item: Shown): boolean => item.special === true || item.kind === 'coringa'

/** Peso da carta na cena. Especial e coringa valem no mínimo uma épica. */
export function tensionOf(item: Shown): RarityId {
  const rarity = rarityOf(item)
  return isExtra(item) && rarity !== 'lendario' ? 'epico' : rarity
}

/** Carimbo que aparece quando a carta vira. */
export function stampOf(item: Shown): GameText | null {
  const rarity = rarityOf(item)
  if (item.kind === 'coringa') return PACKS.coringa
  if (rarity === 'lendario') return PACKS.lendario
  if (item.special) return PACKS.especial
  return rarity === 'epico' ? PACKS.epico : null
}

export function colorOf(item: Shown): string {
  const known = knownOf(item)
  if (known?.kind === 'coringa') return JOKER_COLOR
  return known?.kind === 'peca' ? paintOf(known.set).near.base : RARITY_COLORS[rarityOf(item)]
}

function Back({ color }: { color: string }) {
  return (
    <span className="absolute inset-0 overflow-hidden rounded-xl border-4 border-ink bg-panel backface-hidden">
      <svg viewBox="0 0 90 120" aria-hidden="true" className="size-full" stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M-5-5h100v130H-5z" fill="#302640" />
        <path d="M-5 60L95-10v70L-5 130z" fill="#443750" stroke="none" />
        <path d="M45 26l24 13v26L45 94 21 65V39z" style={{ fill: color }} />
        <path d="M45 26v68L21 65V39z" fill={INK} opacity="0.28" stroke="none" />
        <path d="M28 50l14 6-3 7-11-4zM62 50l-14 6 3 7 11-4z" fill="#fff0d2" />
        <path d="M39 76h12" />
      </svg>
    </span>
  )
}

interface CardFrontProps {
  readonly item: Item
  /** undefined: não diz se é novo ou repetido. */
  readonly fresh?: boolean
}

/** Carta de cena: imagem na carta toda, moldura na cor da raridade. */
export function CardFront({ item, fresh }: CardFrontProps) {
  const { t } = useLang()
  const known = knownOf(item)
  if (!known) return null
  const color = colorOf(item)
  const pilot = known.kind === 'piloto' ? known.pilot : null
  const title = pilot ? pilot.name : known.kind === 'peca' ? t(SLOT_LABELS[known.slot]) : t(PACKS.joker)
  const detail = pilot ? pilot.animeLabel : known.kind === 'peca' ? t(SETS[known.set].label) : t(PACKS.jokerShort)
  return (
    <span className="@container absolute inset-0 rounded-xl border-3 border-ink p-1 text-left" style={{ background: color }}>
      <span className="halftone relative block size-full overflow-hidden rounded-lg border-3 border-ink">
        {pilot && <PilotPhoto pilot={pilot} className="size-full" />}
        {known.kind === 'peca' && <PartArt set={known.set} slot={known.slot} className="mx-auto mt-[6%] w-[86%]" />}
        {known.kind === 'coringa' && <JokerArt className="size-full bg-[#0E9F95] pb-[30%]" />}
        {item.special && <span aria-hidden="true" className="foil absolute inset-0" />}
        {pilot && (
          <span className="absolute top-0 left-0 rounded-br-lg border-r-3 border-b-3 border-ink px-1.5 text-sm leading-snug font-bold text-ink" style={{ background: color }}>
            {t(RARITIES[pilot.rarity].label)}
          </span>
        )}
        {item.special && <span className={`absolute left-0 rounded-r-lg border-y-3 border-r-3 border-ink bg-energy px-1.5 text-sm leading-snug font-bold text-ink ${pilot ? 'top-5' : 'top-2'}`}>{t(PACKS.special)}</span>}
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 border-t-3 border-ink bg-ink px-1.5 py-1 text-white">
          <span className="line-clamp-2 text-sm leading-[1.05] font-bold sm:text-lg sm:leading-tight short:text-sm short:leading-[1.05]">{title}</span>
          <span className="hidden truncate text-sm leading-tight text-soft @[7rem]:block">{detail}</span>
          {item.level > 1 && <LevelPips level={item.level} />}
        </span>
      </span>
      {fresh !== undefined && (
        <span className={`absolute -top-2.5 -right-2 rotate-6 rounded-md border-3 border-ink px-1.5 text-sm leading-snug font-bold ${fresh ? 'bg-energy text-ink' : 'bg-panel text-white'}`}>
          {t(fresh ? SHOP.fresh : SHOP.repeated)}
        </span>
      )}
    </span>
  )
}

/** A mesma carta com verso. Vira quando "shown" liga. */
export function FlipCard({ item, fresh, shown }: CardFrontProps & { readonly shown: boolean }) {
  return (
    <span className="block aspect-[2/3] w-full perspective-midrange">
      <span className={`relative block size-full transition-transform duration-500 ease-[cubic-bezier(0.2,1.25,0.4,1)] transform-3d ${shown ? 'rotate-y-180' : ''}`}>
        <Back color={RARITY_COLORS.comum} />
        <span aria-hidden={!shown} className="absolute inset-0 rotate-y-180 backface-hidden">
          <CardFront item={item} fresh={fresh} />
        </span>
      </span>
    </span>
  )
}
