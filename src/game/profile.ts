import { HEAD_AIM, HULL, LEGS, QUALITY, SYNC, TORSO } from '@/data/balance'
import type { ClassId } from '@/data/classes'
import { HULL_LEVEL, levelFactor } from '@/data/levels'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { boosted } from './boost'
import { fusionName } from './naming'
import { partsBonus, pilotFactor } from './parts'
import { crewOf, type Crew, type RobotBuild } from './robot'
import { activeRivalries, animeSync, hasTotalChaos, type ActiveRivalry } from './synergy'
import { armedWeapons, damagePerSecond, type ArmedWeapon } from './weapons'

/** Números de combate já calculados a partir das peças. Não mudam na luta. */
export interface CombatProfile {
  readonly maxHp: number
  readonly quality: Readonly<Record<SlotId, number>>
  /** Multiplica todo dano do robô. */
  readonly damage: number
  readonly accuracy: number
  readonly dodge: number
  readonly speed: number
  /** Força para empurrar o rival quando os dois se encostam. */
  readonly push: number
  readonly reduction: number
  /** Multiplica o ritmo das armas. */
  readonly haste: number
  readonly fusionRate: number
  readonly regen: number
  readonly thorns: number
  readonly chaosPerk: boolean
  readonly weapons: readonly ArmedWeapon[]
  /** Não cai e quase não sai do lugar. */
  readonly steady: boolean
  /** Chance de desviar tiros. */
  readonly deflect: number
  /** Segundos andando para trás no começo da luta. */
  readonly retreat: number
  /** Dano de cada choque de frente. */
  readonly ram: number
  /** Dano por segundo de todas as armas juntas, já com os bônus. */
  readonly attack: number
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
  const torso = TORSO[crew.tronco.classId]
  const legs = LEGS[crew.pernas.classId]
  const sync = 1 + (animeSync(crew)?.bonus ?? 0)
  const chaos = hasTotalChaos(crew)
  const parts = partsBonus(build.parts)
  const weapons = armedWeapons(build.weapons, build.parts.tronco.set, (slot) => ({ classId: crew[slot].classId, quality: quality[slot] }), build.boost)
  const sum = (pick: (weapon: ArmedWeapon) => number | undefined) => weapons.reduce((total, weapon) => total + (pick(weapon) ?? 0), 0)
  const damage = sync * (1 + (torso.damage ?? 0)) * (1 + parts.damage) * (chaos ? 1 + SYNC.totalChaos.damage : 1)
  const tuned = (slot: SlotId) => 1 + (build.parts[slot].tune ?? 0) / 100
  const haste = 1 + (torso.haste ?? 0) + parts.haste

  return {
    maxHp: Math.round(HULL * torso.hp * levelFactor(HULL_LEVEL, build.parts.tronco.level) * quality.tronco * sync * (1 + parts.hp) * tuned('tronco') * boosted(build.boost, 'casco')),
    quality,
    damage,
    accuracy: HEAD_AIM[crew.cabeca.classId] * (1 + (quality.cabeca - 1) / 2) + (torso.accuracy ?? 0) + parts.accuracy,
    dodge: legs.dodge * quality.pernas + parts.dodge,
    speed: legs.speed * quality.pernas * (1 + sum(({ info }) => info.passive?.speed)),
    push: legs.push * quality.pernas + sum(({ info, power }) => info.passive?.push && info.passive.push * power),
    reduction: (torso.reduction ?? 0) + parts.reduction + sum(({ info, touch }) => (info.passive?.reduction ?? 0) + (touch.reduction ?? 0)),
    haste,
    fusionRate: (1 + (torso.fusionRate ?? 0) + (chaos ? SYNC.totalChaos.fusionRate : 0) + parts.fusionRate) * tuned('cabeca') * boosted(build.boost, 'energia'),
    regen: (torso.regen ?? 0) + parts.regen,
    thorns: (torso.thorns ?? 0) + parts.thorns,
    chaosPerk: torso.chaos ?? false,
    weapons,
    steady: weapons.some(({ info }) => info.passive?.steady),
    deflect: sum(({ info }) => info.passive?.deflect),
    retreat: Math.max(0, ...weapons.map(({ info }) => info.passive?.retreat ?? 0)),
    ram: sum(({ info, power }) => info.passive?.ram && info.passive.ram * power),
    attack: Math.round(sum(damagePerSecond) * damage * haste),
    fusionClasses: SLOT_IDS.map((slot) => crew[slot].classId),
    fusionName: fusionName(crew),
    rivalries: activeRivalries(crew),
  }
}
