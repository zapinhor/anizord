import type { ClassId } from './classes'
import type { RarityId } from './rarities'

/** Números gerais do jogo. Tempos em segundos, distâncias em metros da arena. */

/** Suba a cada mudança que altere o resultado de uma luta com a mesma seed. */
export const BATTLE_VERSION = 5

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

/**
 * Quantas vezes o casco aguenta mais que o número da peça. É o que dita a duração da luta.
 * Cura, escudo e barra de fusão usam a mesma conta, para não mudar de peso junto com ela.
 */
export const HULL = 4.2

export const BATTLE = {
  ticksPerSecond: 30,
  maxSeconds: 90,
  startGap: 8.4,
  arenaHalfWidth: 5,
  /** Os robôs nunca chegam mais perto do que isto. */
  minGap: 1,
  /** Encostados, o mais forte empurra o outro: metros por segundo para cada ponto de diferença. */
  pushSpeed: 0.7,
  maxPush: 0.6,
  /** Quem é jogado para trás ou puxado desliza por este tempo. */
  slideSeconds: 0.3,
  damageSpread: 0.1,
  maxReduction: 0.6,
  minHitChance: 0.35,
  /** Arma encostada não erra: no pior caso pega de raspão. */
  glanceFactor: 0.4,
  /** Folga de alcance entre preparar e acertar o golpe. */
  rangeSlack: 0.6,
  pulseSeconds: 0.5,
} as const

export const SHRINK = {
  startSeconds: 50,
  /** Tempo que as paredes levam até o tamanho mínimo. */
  closeSeconds: 14,
  minHalfWidth: 0.5,
  /** Fração da vida máxima por pulso de quem está encostado na prensa: começa aqui e cresce a cada pulso. */
  crush: 0.015,
  crushStep: 0.004,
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
  ataque: { hp: 390, damage: 0.1 },
  velocidade: { hp: 385, haste: 0.12 },
  laser: { hp: 400, accuracy: 0.1 },
  magia: { hp: 385, fusionRate: 0.25 },
  maldicao: { hp: 385, thorns: 3.5 },
  cura: { hp: 385, regen: 0.007 },
  resistencia: { hp: 405, reduction: 0.06 },
  caos: { hp: 385, chaos: true },
}

export interface LegStats {
  readonly speed: number
  /** Força para empurrar quando os robôs se encostam. */
  readonly push: number
  readonly dodge: number
}

export const LEGS: Readonly<Record<ClassId, LegStats>> = {
  ataque: { speed: 2.2, push: 1.15, dodge: 0.09 },
  velocidade: { speed: 3.1, push: 0.9, dodge: 0.13 },
  laser: { speed: 1.9, push: 0.95, dodge: 0.09 },
  magia: { speed: 1.9, push: 0.95, dodge: 0.1 },
  maldicao: { speed: 2.1, push: 1, dodge: 0.09 },
  cura: { speed: 2, push: 1, dodge: 0.09 },
  resistencia: { speed: 1.7, push: 1.35, dodge: 0.08 },
  caos: { speed: 2.4, push: 1, dodge: 0.1 },
}

/** Mira do robô, por poder de quem está na cabeça. */
export const HEAD_AIM: Readonly<Record<ClassId, number>> = {
  ataque: 0.88,
  velocidade: 0.89,
  laser: 0.95,
  magia: 0.9,
  maldicao: 0.89,
  cura: 0.89,
  resistencia: 0.88,
  caos: 0.87,
}
