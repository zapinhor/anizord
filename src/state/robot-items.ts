import { SLOT_IDS, type SlotId } from '@/data/slots'
import { isWeaponId } from '@/data/weapons'
import { boostOf, type Boost } from '@/game/boost'
import type { RobotBuild } from '@/game/robot'
import { fromSnapshot, type RobotSnapshot, type SnapshotSlot } from '@/game/snapshot'
import type { GameState, Item, SlotItems } from '@/net/types'

interface RobotItems {
  readonly name: string
  readonly slots: Partial<SlotItems>
}

/** Troca os itens encaixados pelos dados deles. Null se faltar algo ou não puder lutar. */
export function snapshotOf(items: readonly Item[], robot: RobotItems, boost: Boost = {}): RobotSnapshot | null {
  const byId = new Map(items.map((item) => [item.id, item]))
  const slots = {} as Record<SlotId, SnapshotSlot>
  for (const slot of SLOT_IDS) {
    const pilot = byId.get(robot.slots[slot]?.pilot ?? '')
    const part = byId.get(robot.slots[slot]?.part ?? '')
    if (pilot?.kind !== 'piloto' || part?.kind !== 'peca') return null
    const weapon = byId.get(robot.slots[slot]?.weapon ?? '')
    if (robot.slots[slot]?.weapon && (weapon?.kind !== 'arma' || !isWeaponId(weapon.ref))) return null
    slots[slot] = { pilot: Number(pilot.ref), pilotLevel: pilot.level, part: part.ref as SnapshotSlot['part'], partLevel: part.level, ...(part.edition ? { partEdition: part.edition } : {}), ...(part.tune ? { partTune: part.tune } : {}), ...(weapon && isWeaponId(weapon.ref) ? { weapon: weapon.ref, weaponLevel: weapon.level, ...(weapon.edition ? { weaponEdition: weapon.edition } : {}), ...(weapon.tune ? { weaponTune: weapon.tune } : {}) } : {}) }
  }
  const snapshot = { name: robot.name, slots, ...(Object.keys(boost).length > 0 ? { boost } : {}) }
  return fromSnapshot(snapshot) ? snapshot : null
}

export function buildOf({ items, robot, prestige }: Pick<GameState, 'items' | 'robot' | 'prestige'>): RobotBuild | null {
  return fromSnapshot(snapshotOf(items, robot, boostOf(prestige.perks)))
}
