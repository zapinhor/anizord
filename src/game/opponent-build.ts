import type { Opponent } from '@/data/opponents'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotPart } from './parts'
import type { RobotBuild } from './robot'
import type { RobotWeapons } from './weapons'

export function opponentBuild({ name, pilots, pilotLevel, sets, partLevel, weapons, weaponLevel }: Opponent): RobotBuild {
  const levels = {} as Record<SlotId, number>
  const parts = {} as Record<SlotId, RobotPart>
  for (const slot of SLOT_IDS) {
    levels[slot] = pilotLevel
    parts[slot] = { set: sets[slot], level: partLevel }
  }
  const arsenal = Object.fromEntries(Object.entries(weapons).map(([slot, id]) => [slot, { id, level: weaponLevel }])) as RobotWeapons
  return { name: name.pt, pilots, levels, parts, weapons: arsenal }
}
