import { RULES } from '@/data/economy'
import { isEdition, type EditionId } from '@/data/editions'
import { kitFor } from '@/data/kits'
import { isLevel } from '@/data/levels'
import { parsePartRef, type PartRef } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { isWeaponId, isWeaponSlot, type WeaponId, type WeaponSlot } from '@/data/weapons'
import { readBoost, type Boost } from './boost'
import type { RobotPart } from './parts'
import { checkBuild, type RobotBuild } from './robot'
import type { RobotWeapon } from './weapons'

export interface SnapshotSlot {
  readonly pilot: number
  readonly pilotLevel: number
  readonly part: PartRef
  readonly partLevel: number
  readonly partEdition?: EditionId
  readonly partTune?: number
  /** Arma do encaixe. Robô antigo ou encaixe vazio não tem. */
  readonly weapon?: WeaponId
  readonly weaponLevel?: number
  readonly weaponEdition?: EditionId
  readonly weaponTune?: number
}

/** Robô como o banco guarda e devolve. */
export interface RobotSnapshot {
  readonly name: string
  readonly slots: Readonly<Record<SlotId, SnapshotSlot>>
  readonly boost?: Boost
}

export function toSnapshot(build: RobotBuild): RobotSnapshot {
  const slots = {} as Record<SlotId, SnapshotSlot>
  for (const slot of SLOT_IDS) {
    const part = build.parts[slot]
    const weapon = isWeaponSlot(slot) ? build.weapons[slot] : undefined
    slots[slot] = { pilot: build.pilots[slot], pilotLevel: build.levels[slot], part: `${part.set}:${slot}`, partLevel: part.level, ...(part.edition ? { partEdition: part.edition } : {}), ...(part.tune ? { partTune: part.tune } : {}), ...(weapon ? { weapon: weapon.id, weaponLevel: weapon.level, ...(weapon.edition ? { weaponEdition: weapon.edition } : {}), ...(weapon.tune ? { weaponTune: weapon.tune } : {}) } : {}) }
  }
  return { name: build.name, slots, ...(build.boost && Object.keys(build.boost).length > 0 ? { boost: build.boost } : {}) }
}

const isTune = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= RULES.maxTune
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Lê um robô vindo de fora. Devolve null se algo não puder lutar. */
export function fromSnapshot(value: unknown): RobotBuild | null {
  if (!isObject(value) || typeof value.name !== 'string' || !isObject(value.slots)) return null
  const boost = readBoost(value.boost)
  if (!boost) return null
  const pilots = {} as Record<SlotId, number>
  const levels = {} as Record<SlotId, number>
  const parts = {} as Record<SlotId, RobotPart>
  const weapons: Partial<Record<WeaponSlot, RobotWeapon>> = {}
  for (const slot of SLOT_IDS) {
    const entry = value.slots[slot]
    if (!isObject(entry) || typeof entry.pilot !== 'number' || typeof entry.part !== 'string') return null
    const part = parsePartRef(entry.part)
    if (!part || part.slot !== slot || !isLevel(entry.pilotLevel) || !isLevel(entry.partLevel)) return null
    const partTune = entry.partTune ?? 0
    if (!isTune(partTune) || (partTune > 0 && !kitFor('peca', entry.part))) return null
    pilots[slot] = entry.pilot
    levels[slot] = entry.pilotLevel
    parts[slot] = { set: part.setId, level: entry.partLevel, ...(isEdition(entry.partEdition) ? { edition: entry.partEdition } : {}), ...(partTune > 0 ? { tune: partTune } : {}) }
    if (entry.weapon === undefined) continue
    if (!isWeaponSlot(slot) || !isWeaponId(entry.weapon) || !isLevel(entry.weaponLevel)) return null
    const tune = entry.weaponTune ?? 0
    if (!isTune(tune)) return null
    weapons[slot] = { id: entry.weapon, level: entry.weaponLevel, ...(isEdition(entry.weaponEdition) ? { edition: entry.weaponEdition } : {}), ...(tune > 0 ? { tune } : {}) }
  }
  const build: RobotBuild = { name: value.name, pilots, levels, parts, weapons, ...(Object.keys(boost).length > 0 ? { boost } : {}) }
  return checkBuild(build).length === 0 ? build : null
}
