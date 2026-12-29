import type { Perks } from '@/data/prestige'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { MOUNT_OF, WEAPON_SLOTS, type WeaponSlot } from '@/data/weapons'
import { boostOf } from '@/game/boost'
import { autoName } from '@/game/naming'
import type { RobotBuild } from '@/game/robot'
import { checkBuild, crewOf, type BuildIssue } from '@/game/robot'
import type { RobotWeapon } from '@/game/weapons'
import type { GameState, Item, SlotItems } from '@/net/types'
import { knownOf } from './items'

/** Montagem em andamento na Oficina, ainda não gravada. */
export interface Draft {
  readonly name: string
  readonly slots: Partial<SlotItems>
}

export const NAME_RULE = "[A-Za-z0-9À-ÖØ-öø-ÿ .'\\-]{2,24}"

const itemOf = (items: readonly Item[], id: string | undefined) => items.find((item) => item.id === id)

/** Põe o piloto no encaixe. Se ele (ou uma cópia) já está em outro, os dois trocam de lugar. */
export function placePilot(draft: Draft, items: readonly Item[], slot: SlotId, id: string): Draft {
  const ref = itemOf(items, id)?.ref
  const current = draft.slots[slot]
  if (!ref || !current) return draft
  const other = SLOT_IDS.find((option) => option !== slot && itemOf(items, draft.slots[option]?.pilot)?.ref === ref)
  const slots = { ...draft.slots, [slot]: { ...current, pilot: id } }
  const moved = other && draft.slots[other]
  if (other && moved) slots[other] = { ...moved, pilot: current.pilot }
  return { ...draft, slots }
}

export function placePart(draft: Draft, slot: SlotId, id: string): Draft {
  const current = draft.slots[slot]
  return current ? { ...draft, slots: { ...draft.slots, [slot]: { ...current, part: id } } } : draft
}

/** Prende a arma no encaixe. Se ela já está na outra mão, as duas trocam. Null deixa o encaixe vazio. */
export function placeWeapon(draft: Draft, slot: WeaponSlot, id: string | null): Draft {
  const wear = (place: WeaponSlot, weapon: string | undefined) => {
    const current = draft.slots[place]
    return current ? { [place]: { pilot: current.pilot, part: current.part, ...(weapon ? { weapon } : {}) } } : {}
  }
  const other = id === null ? undefined : WEAPON_SLOTS.find((option) => option !== slot && draft.slots[option]?.weapon === id)
  if (other && MOUNT_OF[other] !== MOUNT_OF[slot]) return draft
  return { ...draft, slots: { ...draft.slots, ...wear(slot, id ?? undefined), ...(other ? wear(other, draft.slots[slot]?.weapon) : {}) } }
}

/** Robô da montagem, mesmo que ainda não possa lutar. Null se faltar item. */
export function draftBuild(draft: Draft, items: readonly Item[], perks: Perks): RobotBuild | null {
  const pilots = {} as Record<SlotId, number>
  const levels = {} as Record<SlotId, number>
  const parts = {} as Record<SlotId, RobotBuild['parts'][SlotId]>
  for (const slot of SLOT_IDS) {
    const pilot = itemOf(items, draft.slots[slot]?.pilot)
    const part = itemOf(items, draft.slots[slot]?.part)
    const [who, what] = [pilot && knownOf(pilot), part && knownOf(part)]
    if (!pilot || !part || who?.kind !== 'piloto' || what?.kind !== 'peca') return null
    pilots[slot] = who.pilot.id
    levels[slot] = pilot.level
    parts[slot] = { set: what.set, level: part.level, edition: part.edition, ...(part.tune ? { tune: part.tune } : {}) }
  }
  const weapons: Partial<Record<WeaponSlot, RobotWeapon>> = {}
  for (const slot of WEAPON_SLOTS) {
    const item = itemOf(items, draft.slots[slot]?.weapon)
    const known = item && knownOf(item)
    if (item && known?.kind === 'arma') weapons[slot] = { id: known.id, level: item.level, edition: item.edition, ...(item.tune ? { tune: item.tune } : {}) }
  }
  const boost = boostOf(perks)
  return { name: draft.name, pilots, levels, parts, weapons, ...(Object.keys(boost).length > 0 ? { boost } : {}) }
}

export const issuesOf = (build: RobotBuild | null): BuildIssue[] => (build ? checkBuild(build) : [])

export function suggestName(build: RobotBuild): string {
  const crew = crewOf(build)
  return crew ? autoName(crew) : build.name
}

export const draftOf = ({ robot }: Pick<GameState, 'robot'>): Draft => ({ name: robot.name, slots: robot.slots })

export const isSameDraft = (a: Draft, b: Draft) =>
  a.name.trim() === b.name.trim() && SLOT_IDS.every((slot) => a.slots[slot]?.pilot === b.slots[slot]?.pilot && a.slots[slot]?.part === b.slots[slot]?.part && a.slots[slot]?.weapon === b.slots[slot]?.weapon)
