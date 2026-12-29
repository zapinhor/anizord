import type { ClassId } from './classes'
import type { RarityId } from './rarities'

/** Números gerais do jogo. Tempos em segundos, distâncias em metros da arena. */

/** Suba a cada mudança que altere o resultado de uma luta com a mesma seed. */
export const BATTLE_VERSION = 2

export const ENERGY = {
  base: 14,
  /** O tronco não gasta energia: ele aumenta o limite. */
  torsoBonus: { comum: 2, raro: 3, epico: 4, lendario: 5 } satisfies Record<RarityId, number>,
} as const

/** Multiplicador da peça conforme a raridade do piloto. */
export const QUALITY: Readonly<Record<RarityId, number>> = {
  comum: 1,
  raro: 1.06,
  epico: 1.12,
  lendario: 1.24,
}

export const SYNC = {
  /** Do maior para o menor: vale só a primeira faixa alcançada. */
  tiers: [
    { pilots: 5, bonus: 0.3 },
    { pilots: 3, bonus: 0.15 },
    { pilots: 2, bonus: 0.08 },
  ],
  /** Cinco classes diferentes no mesmo robô. */
  totalChaos: { damage: 0.1, fusionRate: 0.25 },
} as const

export const BATTLE = {
  ticksPerSecond: 30,
  maxSeconds: 30,
  startGap: 5,
  arenaHalfWidth: 5,
  /** Os robôs nunca chegam mais perto do que isto. */
  minGap: 1,
  /** Recuar é mais lento do que avançar, para ninguém fugir a luta toda. */
  retreatFactor: 0.55,
  damageSpread: 0.1,
  maxReduction: 0.6,
  minHitChance: 0.35,
  areaDodgedFactor: 0.5,
  /** Folga de alcance entre preparar e acertar o golpe. */
  rangeSlack: 0.6,
  pulseSeconds: 0.5,
} as const

export const SHRINK = {
  startSeconds: 20,
  /** Tempo que as paredes levam até o tamanho mínimo. */
  closeSeconds: 7,
  minHalfWidth: 1,
  /** Fração da vida máxima no primeiro pulso; cresce a mesma quantia a cada pulso. */
  damageStep: 0.012,
} as const

export const FUSION = {
  full: 100,
  windup: 0.9,
  baseDamage: 26,
  /** Pontos de barra por 100% da vida máxima do alvo causada ou recebida. */
  chargeDealt: 110,
  chargeTaken: 110,
} as const

export const RIVALRY = {
  checkSeconds: 3.5,
  chance: 0.5,
  failSeconds: 1.4,
  headAccuracyLoss: 0.3,
  torsoExtraDamage: 0.25,
} as const

export interface TorsoStats {
  readonly hp: number
  readonly damage?: number
  readonly haste?: number
  readonly accuracy?: number
  readonly fusionRate?: number
  readonly reduction?: number
  /** Fração da vida máxima recuperada por segundo. */
  readonly regen?: number
  /** Dano contínuo devolvido a quem acerta de perto. */
  readonly thorns?: number
  /** Sorteia um bônus no começo da luta. */
  readonly chaos?: boolean
}

export const TORSO: Readonly<Record<ClassId, TorsoStats>> = {
  ataque: { hp: 530, damage: 0.1 },
  velocidade: { hp: 520, haste: 0.12 },
  laser: { hp: 540, accuracy: 0.1 },
  magia: { hp: 515, fusionRate: 0.25 },
  maldicao: { hp: 520, thorns: 3.5 },
  cura: { hp: 520, regen: 0.007 },
  resistencia: { hp: 545, reduction: 0.06 },
  caos: { hp: 520, chaos: true },
}

export interface LegStats {
  readonly speed: number
  readonly distance: number
  readonly dodge: number
}

export const LEGS: Readonly<Record<ClassId, LegStats>> = {
  ataque: { speed: 2.7, distance: 1.2, dodge: 0.09 },
  velocidade: { speed: 3.8, distance: 1.6, dodge: 0.13 },
  laser: { speed: 2.4, distance: 5, dodge: 0.08 },
  magia: { speed: 2.4, distance: 3.6, dodge: 0.1 },
  maldicao: { speed: 2.6, distance: 2.2, dodge: 0.09 },
  cura: { speed: 2.5, distance: 3, dodge: 0.09 },
  resistencia: { speed: 2.1, distance: 1.2, dodge: 0.08 },
  caos: { speed: 2.9, distance: 2.4, dodge: 0.1 },
}

/** Precisão base e tempo de recarga do especial, por classe da cabeça. */
export const HEAD: Readonly<Record<ClassId, { accuracy: number; recharge: number }>> = {
  ataque: { accuracy: 0.86, recharge: 7 },
  velocidade: { accuracy: 0.88, recharge: 7 },
  laser: { accuracy: 0.95, recharge: 7.5 },
  magia: { accuracy: 0.9, recharge: 7 },
  maldicao: { accuracy: 0.88, recharge: 7 },
  cura: { accuracy: 0.88, recharge: 8 },
  resistencia: { accuracy: 0.86, recharge: 8 },
  caos: { accuracy: 0.86, recharge: 6 },
}
