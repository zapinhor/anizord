import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotBuild } from '@/game/robot'
import { fromSnapshot, type RobotSnapshot, type SnapshotSlot } from '@/game/snapshot'
import type { GameState, Item, SlotItems } from '@/net/types'

interface RobotItems {
  readonly name: string
  readonly slots: Partial<SlotItems>
}

/** Troca os itens encaixados pelos dados deles. Null se faltar algo ou não puder lutar. */
export function snapshotOf(items: readonly Item[], robot: RobotItems): RobotSnapshot | null {
  const byId = new Map(items.map((item) => [item.id, item]))
  const slots = {} as Record<SlotId, SnapshotSlot>
  for (const slot of SLOT_IDS) {
    const pilot = byId.get(robot.slots[slot]?.pilot ?? '')
    const part = byId.get(robot.slots[slot]?.part ?? '')
    if (pilot?.kind !== 'piloto' || part?.kind !== 'peca') return null
    slots[slot] = { pilot: Number(pilot.ref), pilotLevel: pilot.level, part: part.ref as SnapshotSlot['part'], partLevel: part.level, ...(part.edition ? { partEdition: part.edition } : {}) }
  }
  const snapshot = { name: robot.name, slots }
  return fromSnapshot(snapshot) ? snapshot : null
}

export function buildOf({ items, robot }: Pick<GameState, 'items' | 'robot'>): RobotBuild | null {
  return fromSnapshot(snapshotOf(items, robot))
}
