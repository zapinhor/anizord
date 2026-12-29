import { isEdition, type EditionId } from '@/data/editions'
import { isLevel } from '@/data/levels'
import { parsePartRef, type PartRef } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotPart } from './parts'
import { checkBuild, type RobotBuild } from './robot'

export interface SnapshotSlot {
  readonly pilot: number
  readonly pilotLevel: number
  readonly part: PartRef
  readonly partLevel: number
  readonly partEdition?: EditionId
}

/** Robô como o banco guarda e devolve. */
export interface RobotSnapshot {
  readonly name: string
  readonly slots: Readonly<Record<SlotId, SnapshotSlot>>
}

export function toSnapshot(build: RobotBuild): RobotSnapshot {
  const slots = {} as Record<SlotId, SnapshotSlot>
  for (const slot of SLOT_IDS) {
    const part = build.parts[slot]
    slots[slot] = { pilot: build.pilots[slot], pilotLevel: build.levels[slot], part: `${part.set}:${slot}`, partLevel: part.level, ...(part.edition ? { partEdition: part.edition } : {}) }
  }
  return { name: build.name, slots }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Lê um robô vindo de fora. Devolve null se algo não puder lutar. */
export function fromSnapshot(value: unknown): RobotBuild | null {
  if (!isObject(value) || typeof value.name !== 'string' || !isObject(value.slots)) return null
  const pilots = {} as Record<SlotId, number>
  const levels = {} as Record<SlotId, number>
  const parts = {} as Record<SlotId, RobotPart>
  for (const slot of SLOT_IDS) {
    const entry = value.slots[slot]
    if (!isObject(entry) || typeof entry.pilot !== 'number' || typeof entry.part !== 'string') return null
    const part = parsePartRef(entry.part)
    if (!part || part.slot !== slot || !isLevel(entry.pilotLevel) || !isLevel(entry.partLevel)) return null
    pilots[slot] = entry.pilot
    levels[slot] = entry.pilotLevel
    parts[slot] = { set: part.setId, level: entry.partLevel, ...(isEdition(entry.partEdition) ? { edition: entry.partEdition } : {}) }
  }
  const build: RobotBuild = { name: value.name, pilots, levels, parts }
  return checkBuild(build).length === 0 ? build : null
}
