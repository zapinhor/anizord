import type { SetId } from '@/data/sets'
import type { ClassId } from '@/data/classes'
import type { EditionId } from '@/data/editions'
import { levelFactor } from '@/data/levels'
import { TOUCH, type Touch } from '@/data/moves'
import { FISTS, LOAD, MOUNT_OF, WEAPON_AFFINITY, WEAPON_LEVEL, WEAPON_MATCH, WEAPON_SLOTS, WEAPONS, type WeaponId, type WeaponInfo, type WeaponSlot } from '@/data/weapons'
import { boosted, type Boost } from './boost'
import type { RobotParts } from './parts'

/** Arma presa no robô. */
export interface RobotWeapon {
  readonly id: WeaponId
  readonly level: number
  /** Só muda a pintura. Quem define a força é o nível. */
  readonly edition?: EditionId | null
  /** Afinação dos palpites e dos kits, em % a mais de força. */
  readonly tune?: number
}

/** Encaixe sem arma fica de fora. */
export type RobotWeapons = Partial<Readonly<Record<WeaponSlot, RobotWeapon>>>

export interface LoadUse {
  readonly weight: number
  readonly limit: number
  readonly fits: boolean
}

export const loadLimit = (parts: RobotParts): number => LOAD.base + LOAD.perLevel * (parts.tronco.level - 1)

export function loadUse(weapons: RobotWeapons, parts: RobotParts): LoadUse {
  const weight = WEAPON_SLOTS.reduce((sum, slot) => sum + (weapons[slot] ? WEAPONS[weapons[slot].id].weight : 0), 0)
  const limit = loadLimit(parts)
  return { weight, limit, fits: weight <= limit }
}

export const fitsSlot = (id: WeaponId, slot: WeaponSlot): boolean => WEAPONS[id].mount === MOUNT_OF[slot]

/** Arma pronta para a luta, com tudo que não muda no meio dela já calculado. */
export interface ArmedWeapon {
  readonly slot: WeaponSlot
  /** null: mão vazia. */
  readonly id: WeaponId | null
  readonly info: WeaponInfo
  /** Multiplica dano, cura e a resistência do escudo. */
  readonly power: number
  readonly rate: number
  readonly touch: Touch
}

export interface Operator {
  readonly classId: ClassId
  /** Raridade, nível e combinações do piloto com a peça. */
  readonly quality: number
}

/** Armas do robô. Mão vazia vira punho; costas e base vazias não fazem nada. */
export function armedWeapons(weapons: RobotWeapons, torso: SetId, operatorOf: (slot: WeaponSlot) => Operator, boost?: Boost): ArmedWeapon[] {
  return WEAPON_SLOTS.flatMap((slot) => {
    const weapon = weapons[slot]
    if (!weapon && MOUNT_OF[slot] !== 'mao') return []
    const info = weapon ? WEAPONS[weapon.id] : FISTS
    const { classId, quality } = operatorOf(slot)
    const touch = TOUCH[classId]
    const match = weapon ? 1 + (info.power === classId ? WEAPON_MATCH : 0) + (info.paint === torso ? WEAPON_AFFINITY : 0) : 1
    return [{ slot, id: weapon?.id ?? null, info, power: quality * match * levelFactor(WEAPON_LEVEL, weapon?.level ?? 1) * (1 + (weapon?.tune ?? 0) / 100) * boosted(boost, MOUNT_OF[slot]) * (touch.damage ?? 1), rate: touch.rate ?? 1, touch }]
  })
}

/** Dano por segundo que a arma tenta causar, sem contar erro, escudo nem ajuda. */
export function damagePerSecond({ info, power, rate, touch }: Pick<ArmedWeapon, 'info' | 'power' | 'rate' | 'touch'>): number {
  const luck = touch.luck ? (touch.luck[0] + touch.luck[1]) / 2 : 1
  const burn = info.burn ? info.burn.damage : 0
  const each = (info.damage * (info.close ?? 1) * luck * (1 + (touch.curse ?? 0)) + burn) * (info.shots ?? 1)
  return (each * power * rate) / info.every
}
