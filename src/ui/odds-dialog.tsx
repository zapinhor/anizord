'use client'

import { drawOdds, EXTRA_CARDS, EXTRA_COUNT, RULES } from '@/data/economy'
import { EDITION_IDS, EDITIONS } from '@/data/editions'
import { partWeights, pilotsOfPack, weaponsOfPack, type PartPack, type PilotPack, type WeaponPack } from '@/data/packs'
import { RARITIES } from '@/data/rarities'
import { parsePartRef } from '@/data/sets'
import { MOUNT_LABELS, WEAPONS } from '@/data/weapons'
import { SHOP } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { nameOf } from '@/state/items'
import { Dialog } from './bits'
import { percentOf } from './fact'
import { PilotPhoto } from './pilot-photo'
import { PartArt, WeaponArt } from './robot-art'

const Chance = ({ value }: { value: number }) => <span className="font-bold tabular-nums">{percentOf(value)}%</span>
const ROW = 'flex items-center gap-3 border-t-2 border-night py-1.5'
const faded = (owned: boolean) => (owned ? '' : 'opacity-45 grayscale')

const EXTRA_PERCENT = EXTRA_COUNT.reduce((sum, { count, percent }) => (count > 0 ? sum + percent : sum), 0)

const EXTRA_WEIGHT = EXTRA_CARDS.reduce((sum, { weight }) => sum + weight, 0)
/** Parte de cada tipo entre as cartas extras, em %. */
const shareOf = (id: (typeof EXTRA_CARDS)[number]['id']) => ((EXTRA_CARDS.find((card) => card.id === id)?.weight ?? 0) * 100) / EXTRA_WEIGHT

function ExtrasNote() {
  const { t } = useLang()
  const editions = EDITION_IDS.map((id) => `${t(EDITIONS[id].label)} ${shareOf(id)}%`).join(', ')
  return <p className="text-soft">{t(PACKS.extras, { base: RULES.cardsPerPack, percent: EXTRA_PERCENT, special: shareOf('brilhante'), joker: shareOf('coringa'), editions })}</p>
}

export function PilotOdds({ pack, items, onClose }: { pack: PilotPack; items: readonly Item[]; onClose: () => void }) {
  const { t } = useLang()
  const pilots = pilotsOfPack(pack.id)
  const odds = drawOdds(pilots)
  const owned = new Set(items.map(({ ref }) => ref))
  const rows = [...pilots].sort((a, b) => b.cost - a.cost || b.favourites - a.favourites)
  return (
    <Dialog title={`${t(SHOP.oddsTitle)}: ${t(pack.label)}`} onClose={onClose}>
      <ExtrasNote />
      <p className="my-2">{t(SHOP.oddsNote)}</p>
      <ul>
        {rows.map((pilot) => (
          <li key={pilot.id} className={ROW}>
            <PilotPhoto pilot={pilot} className={`size-12 shrink-0 rounded-lg ${faded(owned.has(String(pilot.id)))}`} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-bold">{pilot.name}</span>
              <span className="text-soft">
                {t(RARITIES[pilot.rarity].label)}, {pilot.animeLabel}
              </span>
            </span>
            <Chance value={odds.get(pilot.id) ?? 0} />
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

export function PartOdds({ pack, items, onClose }: { pack: PartPack; items: readonly Item[]; onClose: () => void }) {
  const { t } = useLang()
  const owned = new Set(items.map(({ ref }) => ref))
  const rows = partWeights(pack).sort((a, b) => b.weight - a.weight)
  const total = rows.reduce((sum, { weight }) => sum + weight, 0)
  return (
    <Dialog title={`${t(SHOP.oddsTitle)}: ${t(pack.label)}`} onClose={onClose}>
      <ExtrasNote />
      <p className="my-2">{t(SHOP.partOddsNote)}</p>
      <ul>
        {rows.map(({ ref, weight }) => {
          const part = parsePartRef(ref)
          return (
            <li key={ref} className={ROW}>
              <span className={`halftone block w-14 shrink-0 overflow-hidden rounded-lg ${faded(owned.has(ref))}`}>{part && <PartArt set={part.setId} slot={part.slot} className="w-full" />}</span>
              <span className="min-w-0 flex-1 leading-tight font-bold">{t(nameOf({ kind: 'peca', ref }))}</span>
              <Chance value={weight / total} />
            </li>
          )
        })}
      </ul>
    </Dialog>
  )
}

export function WeaponOdds({ pack, items, onClose }: { pack: WeaponPack; items: readonly Item[]; onClose: () => void }) {
  const { t } = useLang()
  const weapons = weaponsOfPack(pack.id).map((id) => ({ id, ...WEAPONS[id] }))
  const odds = drawOdds(weapons)
  const owned = new Set(items.map(({ ref }) => ref))
  const rows = [...weapons].sort((a, b) => (odds.get(a.id) ?? 0) - (odds.get(b.id) ?? 0))
  return (
    <Dialog title={`${t(SHOP.oddsTitle)}: ${t(pack.label)}`} onClose={onClose}>
      <ExtrasNote />
      <p className="my-2">{t(SHOP.oddsNote)}</p>
      <ul>
        {rows.map(({ id, label, text, rarity, mount }) => (
          <li key={id} className={ROW}>
            <span className={`halftone block w-14 shrink-0 overflow-hidden rounded-lg p-1 ${faded(owned.has(id))}`}>
              <WeaponArt id={id} className="w-full" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-bold">{t(label)}</span>
              <span className="block text-soft">
                {t(RARITIES[rarity].label)}, {t(MOUNT_LABELS[mount]).toLowerCase()}
              </span>
              {t(text)}
            </span>
            <Chance value={odds.get(id) ?? 0} />
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
