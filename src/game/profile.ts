import { HEAD, LEGS, QUALITY, SYNC, TORSO } from '@/data/balance'
import type { ClassId } from '@/data/classes'
import { LEFT_ARM, RIGHT_ARM, SPECIAL, type AttackMove, type LeftArm, type SpecialMove } from '@/data/moves'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { fusionName } from './naming'
import { partsBonus, pilotFactor } from './parts'
import { crewOf, type Crew, type RobotBuild } from './robot'
import { activeRivalries, animeSync, hasTotalChaos, type ActiveRivalry } from './synergy'

/** Números de combate já calculados a partir das peças. Não mudam na luta. */
export interface CombatProfile {
  readonly maxHp: number
  readonly quality: Readonly<Record<SlotId, number>>
  /** Multiplica todo dano do robô. */
  readonly damage: number
  readonly accuracy: number
  readonly dodge: number
  readonly speed: number
  readonly distance: number
  readonly reduction: number
  /** Multiplica a velocidade das recargas. */
  readonly haste: number
  readonly fusionRate: number
  readonly regen: number
  readonly thorns: number
  readonly chaosPerk: boolean
  readonly right: AttackMove
  readonly left: LeftArm
  readonly special: SpecialMove
  readonly specialRecharge: number
  readonly fusionClasses: readonly ClassId[]
  readonly fusionName: GameText
  readonly rivalries: readonly ActiveRivalry[]
}

/** Números de combate de um robô. Lança erro se algum piloto não existir. */
export function buildProfile(build: RobotBuild): CombatProfile {
  const crew: Crew | null = crewOf(build)
  if (!crew) throw new Error(`Robô inválido (${build.name}): piloto-desconhecido`)
  const quality = Object.fromEntries(
    SLOT_IDS.map((slot) => [
      slot,
      QUALITY[crew[slot].rarity] * pilotFactor(crew[slot], build.levels[slot], slot, build.parts[slot]),
    ]),
  ) as Record<SlotId, number>
  const head = HEAD[crew.cabeca.classId]
  const torso = TORSO[crew.tronco.classId]
  const legs = LEGS[crew.pernas.classId]
  const sync = 1 + (animeSync(crew)?.bonus ?? 0)
  const chaos = hasTotalChaos(crew)
  const parts = partsBonus(build.parts)

  return {
    maxHp: Math.round(torso.hp * quality.tronco * sync * (1 + parts.hp)),
    quality,
    damage: sync * (1 + (torso.damage ?? 0)) * (1 + parts.damage) * (chaos ? 1 + SYNC.totalChaos.damage : 1),
    accuracy: head.accuracy * (1 + (quality.cabeca - 1) / 2) + (torso.accuracy ?? 0) + parts.accuracy,
    dodge: legs.dodge * quality.pernas + parts.dodge,
    speed: legs.speed * quality.pernas,
    distance: legs.distance,
    reduction: (torso.reduction ?? 0) + parts.reduction,
    haste: 1 + (torso.haste ?? 0) + parts.haste,
    fusionRate: 1 + (torso.fusionRate ?? 0) + (chaos ? SYNC.totalChaos.fusionRate : 0) + parts.fusionRate,
    regen: (torso.regen ?? 0) + parts.regen,
    thorns: (torso.thorns ?? 0) + parts.thorns,
    chaosPerk: torso.chaos ?? false,
    right: RIGHT_ARM[crew.bracoDireito.classId],
    left: LEFT_ARM[crew.bracoEsquerdo.classId],
    special: SPECIAL[crew.cabeca.classId],
    specialRecharge: head.recharge / quality.cabeca,
    fusionClasses: SLOT_IDS.map((slot) => crew[slot].classId),
    fusionName: fusionName(crew),
    rivalries: activeRivalries(crew),
  }
}
