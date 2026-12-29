import { MAX_LEVEL } from './levels'
import type { Pilot } from './pilots'
import type { RarityId } from './rarities'

/**
 * Regras da economia. O banco recebe estes números por "npm run db:catalog",
 * e é ele quem cobra e paga: mudar só aqui não muda o jogo publicado.
 */
export const RULES = {
  cycleSeconds: 4 * 60 * 60,
  /** Ciclos que se acumulam sem o jogador entrar. */
  maxCycles: 6,
  startCoins: 400,
  universePrice: 250,
  mixedBoxPrice: 120,
  setBoxPrice: 260,
  partsPerBox: 3,
  winCoins: 18,
  loseCoins: 6,
  /** Lutas de ranking que pagam moedas em cada ciclo. */
  paidFightsPerCycle: 5,
  winsPerPilot: 3,
  startTrophies: 1000,
  auctionFeePercent: 5,
  auctionMinPrice: 10,
  auctionMaxPrice: 1_000_000,
  auctionStepPercent: 5,
  maxOpenAuctions: 5,
  maxOpenOffers: 10,
  maxItemsPerSide: 5,
  /** Moedas por ciclo de quem tem o set ou o universo inteiro no nível 1. Cada nível dobra. */
  setBonus: 10,
  universeBonus: 25,
  maxWishes: 20,
  offerHours: 48,
  maxGigs: 2,
  campaignBaseCoins: 80,
  campaignStepCoins: 20,
} as const

export const AUCTION_HOURS = [4, 12, 24] as const

/** Chance relativa de cada raridade dentro de um universo. */
export const RARITY_WEIGHT: Readonly<Record<RarityId, number>> = { comum: 100, raro: 45, epico: 18, lendario: 6 }

/** Quantos personagens vêm em um universo, com a chance em %. */
export const UNIVERSE_COUNT = [
  { count: 2, percent: 45 },
  { count: 3, percent: 35 },
  { count: 4, percent: 15 },
  { count: 5, percent: 5 },
] as const

const PILOT_INCOME: Readonly<Record<RarityId, number>> = { comum: 4, raro: 7, epico: 12, lendario: 25 }
const PART_INCOME = 3
/** Cada nível rende um pouco mais que as duas cartas que ele custou. */
const LEVEL_INCOME = [1, 2.25, 5, 11, 24] as const

export function pilotIncome(rarity: RarityId, level: number): number {
  return Math.round(PILOT_INCOME[rarity] * (LEVEL_INCOME[level - 1] ?? 0))
}

export function partIncome(level: number): number {
  return Math.round(PART_INCOME * (LEVEL_INCOME[level - 1] ?? 0))
}

export const LEVELS: readonly number[] = Array.from({ length: MAX_LEVEL }, (_, index) => index + 1)

/** Chance de cada piloto sair em um sorteio entre os da lista, de 0 a 1. */
export function drawOdds(pilots: readonly Pilot[]): Map<number, number> {
  const total = pilots.reduce((sum, pilot) => sum + RARITY_WEIGHT[pilot.rarity], 0)
  return new Map(pilots.map((pilot) => [pilot.id, RARITY_WEIGHT[pilot.rarity] / total]))
}

export function campaignCoins(stage: number): number {
  return RULES.campaignBaseCoins + RULES.campaignStepCoins * (stage - 1)
}
