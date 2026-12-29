import type { Opponent } from '@/data/opponents'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotPart } from './parts'
import type { RobotBuild } from './robot'

export function opponentBuild({ name, pilots, pilotLevel, sets, partLevel }: Opponent): RobotBuild {
  const levels = {} as Record<SlotId, number>
  const parts = {} as Record<SlotId, RobotPart>
  for (const slot of SLOT_IDS) {
    levels[slot] = pilotLevel
    parts[slot] = { set: sets[slot], level: partLevel }
  }
  return { name: name.pt, pilots, levels, parts }
}
