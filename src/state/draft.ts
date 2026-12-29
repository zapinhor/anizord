import { SLOT_IDS, type SlotId } from '@/data/slots'
import { autoName } from '@/game/naming'
import type { RobotBuild } from '@/game/robot'
import { checkBuild, crewOf, type BuildIssue } from '@/game/robot'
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

/** Robô da montagem, mesmo que ainda não possa lutar. Null se faltar item. */
export function draftBuild(draft: Draft, items: readonly Item[]): RobotBuild | null {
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
    parts[slot] = { set: what.set, level: part.level, edition: part.edition }
  }
  return { name: draft.name, pilots, levels, parts }
}

export const issuesOf = (build: RobotBuild | null): BuildIssue[] => (build ? checkBuild(build) : [])

export function suggestName(build: RobotBuild): string {
  const crew = crewOf(build)
  return crew ? autoName(crew) : build.name
}

export const draftOf = ({ robot }: Pick<GameState, 'robot'>): Draft => ({ name: robot.name, slots: robot.slots })

export const isSameDraft = (a: Draft, b: Draft) =>
  a.name.trim() === b.name.trim() && SLOT_IDS.every((slot) => a.slots[slot]?.pilot === b.slots[slot]?.pilot && a.slots[slot]?.part === b.slots[slot]?.part)
