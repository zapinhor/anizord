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
  universePrice: 400,
  mixedBoxPrice: 200,
  setBoxPrice: 420,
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
  /** Moedas por ciclo de quem tem o set ou o universo inteiro, vezes o nível da carta mais fraca. */
  setBonus: 5,
  universeBonus: 10,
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

/**
 * Renda por ciclo. Só a melhor cópia de cada carta rende: se toda cópia rendesse,
 * a renda compraria mais renda e cresceria sem limite. Cópias repetidas são para fundir.
 */
const PILOT_INCOME: Readonly<Record<RarityId, number>> = { comum: 2, raro: 3, epico: 5, lendario: 10 }
const PILOT_LEVEL_INCOME = [1, 1.5, 2, 3, 4] as const
const PART_INCOME = [1, 2, 3, 4, 6] as const

export function pilotIncome(rarity: RarityId, level: number): number {
  return Math.round(PILOT_INCOME[rarity] * (PILOT_LEVEL_INCOME[level - 1] ?? 0))
}

export function partIncome(level: number): number {
  return PART_INCOME[level - 1] ?? 0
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
