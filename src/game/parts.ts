import type { EditionId } from '@/data/editions'
import { bestSlotOf } from '@/data/affinity'
import { levelFactor, MATCH_BONUS, PART_LEVEL, PILOT_LEVEL } from '@/data/levels'
import type { Pilot } from '@/data/pilots'
import { SET_IDS, SET_TIERS, SETS, STAT_IDS, STAT_VALUE, type SetId, type StatId } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'

/** Peça encaixada no robô. */
export interface RobotPart {
  /** Só muda a pintura. Quem define a força é o nível. */
  readonly edition?: EditionId | null
  readonly set: SetId
  readonly level: number
  /** Melhora dos kits, em %: casco no tronco, barra de fusão na cabeça. */
  readonly tune?: number
}

export type RobotParts = Readonly<Record<SlotId, RobotPart>>

/** Atributos de uma peça já no nível dela, como fração (0.06 = 6%). */
export function partStats({ set, level }: RobotPart): Partial<Record<StatId, number>> {
  const factor = levelFactor(PART_LEVEL, level)
  const stats: Partial<Record<StatId, number>> = {}
  for (const id of STAT_IDS) {
    const points = SETS[set].stats[id]
    if (points) stats[id] = points * STAT_VALUE[id] * factor
  }
  return stats
}

export interface ActiveSet {
  readonly set: SetId
  readonly parts: number
  /** 1 com o set completo, 0.5 com a metade. */
  readonly share: number
}

/** Sets com peças suficientes para dar bônus. */
export function activeSets(parts: RobotParts): ActiveSet[] {
  return SET_IDS.flatMap((set) => {
    const count = SLOT_IDS.filter((slot) => parts[slot].set === set).length
    const tier = SET_TIERS.find((option) => count >= option.parts)
    return tier ? [{ set, parts: count, share: tier.share }] : []
  })
}

export interface PartsBonus {
  readonly hp: number
  readonly damage: number
  readonly haste: number
  readonly accuracy: number
  readonly dodge: number
  readonly reduction: number
  readonly fusionRate: number
  readonly regen: number
  readonly thorns: number
}

/** Soma dos atributos das cinco peças com os bônus de set. */
export function partsBonus(parts: RobotParts): PartsBonus {
  const total = { hp: 0, damage: 0, haste: 0, accuracy: 0, dodge: 0, reduction: 0, fusionRate: 0, regen: 0, thorns: 0 }
  for (const slot of SLOT_IDS) {
    const stats = partStats(parts[slot])
    for (const id of STAT_IDS) total[id] += stats[id] ?? 0
  }
  for (const { set, share } of activeSets(parts)) {
    const { bonus } = SETS[set]
    for (const key of Object.keys(bonus) as (keyof typeof bonus)[]) total[key] += (bonus[key] ?? 0) * share
  }
  return total
}

export interface PilotMatch {
  /** O poder do piloto é o do set da peça. */
  readonly power: boolean
  /** O piloto está na parte do corpo em que é melhor. */
  readonly slot: boolean
}

export function pilotMatch(pilot: Pilot, slot: SlotId, part: RobotPart): PilotMatch {
  return { power: SETS[part.set].power === pilot.classId, slot: bestSlotOf(pilot.id) === slot }
}

/** Multiplica a qualidade do encaixe: nível do piloto e combinações dele com a peça. */
export function pilotFactor(pilot: Pilot, level: number, slot: SlotId, part: RobotPart): number {
  const match = pilotMatch(pilot, slot, part)
  const bonus = (match.power ? MATCH_BONUS.power : 0) + (match.slot ? MATCH_BONUS.slot : 0)
  return levelFactor(PILOT_LEVEL, level) * (1 + bonus)
}
