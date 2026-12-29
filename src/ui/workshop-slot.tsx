'use client'

import { SETS } from '@/data/sets'
import { SLOT_LABELS, type SlotId } from '@/data/slots'
import { isWeaponSlot } from '@/data/weapons'
import { pilotMatch } from '@/game/parts'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import type { Item } from '@/net/types'
import type { Draft } from '@/state/draft'
import { knownOf } from '@/state/items'
import { PilotPhoto } from './pilot-photo'
import { WeaponArt } from './robot-art'

interface SlotButtonProps {
  readonly slot: SlotId
  readonly draft: Draft
  readonly items: readonly Item[]
  readonly active: boolean
  readonly onClick: () => void
}

/** Um encaixe do robô: quem pilota, a peça e a arma presa nela. */
export function SlotButton({ slot, draft, items, active, onClick }: SlotButtonProps) {
  const { t } = useLang()
  const find = (id: string | undefined) => items.find((item) => item.id === id)
  const { pilot: pilotId, part: partId, weapon: weaponId } = draft.slots[slot] ?? {}
  const [pilotItem, partItem, weaponItem] = [find(pilotId), find(partId), find(weaponId)]
  const [pilot, part, weapon] = [pilotItem && knownOf(pilotItem), partItem && knownOf(partItem), weaponItem && knownOf(weaponItem)]
  const match = pilot?.kind === 'piloto' && part?.kind === 'peca' && partItem ? pilotMatch(pilot.pilot, slot, { set: part.set, level: partItem.level }) : null
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-h-16 cursor-pointer items-center gap-2 rounded-xl border-3 px-2 py-2 sm:gap-3 sm:px-3 text-left ${active ? 'border-energy bg-panel' : 'border-night bg-panel hover:border-line'}`}
    >
      <span className="relative shrink-0">
        {pilot?.kind === 'piloto' && <PilotPhoto pilot={pilot.pilot} className="block h-20 w-15 rounded-lg" />}
        {match && (match.power || match.slot) && (
          <span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-energy text-center text-sm leading-tight font-bold text-ink">+{(match.power ? 5 : 0) + (match.slot ? 5 : 0)}%</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-soft">{t(SLOT_LABELS[slot])}</span>
        <span className="line-clamp-2 leading-tight font-bold break-words">{pilot?.kind === 'piloto' && pilot.pilot.name}</span>
        <span className="block truncate text-sm leading-tight">{part?.kind === 'peca' && t(SETS[part.set].label)}</span>
        {isWeaponSlot(slot) && <span className="line-clamp-2 text-sm leading-tight font-bold text-energy">{weapon?.kind === 'arma' ? t(weapon.info.label) : t(WEAPON.empty)}</span>}
      </span>
      {weapon?.kind === 'arma' && (
        <span className="halftone hidden size-16 shrink-0 items-center justify-center rounded-lg min-[420px]:flex lg:hidden xl:flex">
          <WeaponArt id={weapon.id} edition={weaponItem?.edition} className="w-full" />
        </span>
      )}
    </button>
  )
}
