import type { EditionId } from './editions'
import { MAX_LEVEL } from './levels'
import type { RarityId } from './rarities'

/**
 * Regras da economia. O banco recebe estes números por "npm run db:catalog",
 * e é ele quem cobra e paga: mudar só aqui não muda o jogo publicado.
 */
export const RULES = {
  cycleSeconds: 4 * 60 * 60,
  /** Ciclos que se acumulam sem o jogador entrar. */
  maxCycles: 6,
  /** Dá para abrir um Multiverso logo de cara. */
  startCoins: 700,
  /** Universo de pilotos: o Multiverso e os de um poder só. */
  pilotPackPrice: 700,
  powerPackPrice: 900,
  /** Caixa de peças: geral e de um atributo só. */
  partPackPrice: 400,
  statPackPrice: 520,
  /** Caixa de armas: geral e de um encaixe só. */
  weaponPackPrice: 500,
  mountPackPrice: 620,
  /** Cartas que todo pacote e toda caixa trazem. As extras vêm além destas. */
  cardsPerPack: 5,
  /** Quantos dá para comprar por vez e quantos se abrem juntos. */
  maxPacksPerBuy: 999,
  packsPerOpening: 5,
  /** Caixa grátis do ciclo: as outras cartas, até completar, são peças. */
  pilotsPerCycleBox: 3,
  weaponsPerCycleBox: 1,
  /** Quantas vezes a carta brilhante rende mais que a comum. */
  specialIncome: 2,
  winCoins: 18,
  loseCoins: 6,
  /** Lutas de ranking que pagam moedas em cada ciclo. */
  paidFightsPerCycle: 5,
  winsPerPilot: 3,
  /** Vitórias seguidas no ranking que dão uma coroa, e quantas se guardam. Cada uma melhora um piloto de prêmio. */
  winsPerCrown: 5,
  maxCrowns: 3,
  /** Trocar o próximo rival do ranking. */
  skipPrice: 15,
  /** O robô parado também ganha, quando vence quem veio lutar com ele. */
  defenseCoins: 6,
  paidDefensesPerCycle: 5,
  /** Campeonato: entradas por dia e chance de o rival ser o robô de outro jogador, em %. */
  cupRunsPerDay: 3,
  cupGuestPercent: 35,
  /** Palpites: quantos por ciclo, quanto cada acerto afina a arma (de 1 a tuneStep, em %) e até onde vai. */
  guessesPerCycle: 3,
  tuneStep: 3,
  maxTune: 10,
  /** Kits de ferramentas: quanto cada um melhora a carta (em %, no mesmo limite dos palpites), preço e compras por dia. */
  kitStep: 2,
  kitPrice: 300,
  kitsPerDay: 3,
  /** Prestígio: quantas vezes dá para recomeçar a campanha, pontos de cada vez, níveis por melhoria e o preço de redistribuir. */
  maxPrestige: 10,
  prestigePoints: 3,
  perkMax: 5,
  perkResetPrice: 2000,
  /** Quanto os rivais da campanha ficam mais fortes a cada recomeço, em %. */
  prestigeRival: 2,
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
  /** Sucataria: preço por raridade, da peça de nível 1, do coringa e quantas vezes a brilhante custa mais. */
  bazaarComum: 260,
  bazaarRaro: 620,
  bazaarEpico: 1900,
  bazaarLendario: 6500,
  bazaarPart: 150,
  bazaarJoker: 3500,
  bazaarShiny: 4,
  /** Quanto a arma custa lá, em % do preço de um piloto da mesma raridade. */
  bazaarWeaponPercent: 70,
  /** Cartas na vitrine do perfil. */
  showcaseSize: 6,
  maxFriends: 100,
  /** Pacotes sem coringa de especial até um vir garantido. */
  pityPacks: 300,
  /** Uma volta da roleta. Só moedas do jogo. */
  wheelPrice: 700,
  /** Chance de a fusão de uma brilhante com uma comum sair brilhante, em %. */
  shinyFusePercent: 75,
  /** Descanso de quem estava num posto que pagou. */
  postRestHours: 12,
  /** Comitê: pontos de voto que decidem na hora, prazo, tamanho da mesa e limites por dia. */
  proposalVotes: 10,
  proposalHours: 48,
  proposalReturnDays: 7,
  committeeSeats: 5,
  suggestionsPerDay: 3,
  paidVotesPerDay: 10,
  voteCoins: 25,
  campaignBaseCoins: 80,
  campaignStepCoins: 20,
} as const

export const AUCTION_HOURS = [4, 12, 24] as const

/** Chance de cada raridade em cada carta de pacote, em %. */
export const RARITY_WEIGHT: Readonly<Record<RarityId, number>> = { comum: 60, raro: 27, epico: 10, lendario: 3 }

/** Quantas cartas extras vêm além das 5, com a chance em %. */
export const EXTRA_COUNT = [
  { count: 0, percent: 60 },
  { count: 1, percent: 30 },
  { count: 2, percent: 10 },
] as const

/** O que cada carta extra é, em 10.000. O coringa de cada especial é extremamente raro. */
export const EXTRA_CARDS = [
  { id: 'brilhante', weight: 8850 },
  { id: 'coringa', weight: 1000 },
  { id: 'aurora', weight: 80 },
  { id: 'blindada', weight: 40 },
  { id: 'magma', weight: 20 },
  { id: 'eclipse', weight: 10 },
] as const satisfies readonly { readonly id: 'brilhante' | 'coringa' | EditionId; readonly weight: number }[]

/**
 * Renda por ciclo. Só a melhor cópia de cada carta rende: se toda cópia rendesse,
 * a renda compraria mais renda e cresceria sem limite. Cópias repetidas são para fundir.
 */
const PILOT_INCOME: Readonly<Record<RarityId, number>> = { comum: 2, raro: 3, epico: 5, lendario: 10 }
const PILOT_LEVEL_INCOME = [1, 1.5, 2, 3, 4] as const
const PART_INCOME = [1, 2, 3, 4, 6] as const
const WEAPON_INCOME: Readonly<Record<RarityId, number>> = { comum: 1, raro: 2, epico: 3, lendario: 6 }

export function pilotIncome(rarity: RarityId, level: number): number {
  return Math.round(PILOT_INCOME[rarity] * (PILOT_LEVEL_INCOME[level - 1] ?? 0))
}

export function partIncome(level: number): number {
  return PART_INCOME[level - 1] ?? 0
}

export function weaponIncome(rarity: RarityId, level: number): number {
  return Math.round(WEAPON_INCOME[rarity] * (PILOT_LEVEL_INCOME[level - 1] ?? 0))
}

export const LEVELS: readonly number[] = Array.from({ length: MAX_LEVEL }, (_, index) => index + 1)

/** Chance de cada piloto ou arma sair em um sorteio entre os da lista, de 0 a 1. A raridade sai antes da carta. */
export function drawOdds<Id>(cards: readonly { readonly id: Id; readonly rarity: RarityId }[]): Map<Id, number> {
  const amount = new Map<RarityId, number>()
  for (const { rarity } of cards) amount.set(rarity, (amount.get(rarity) ?? 0) + 1)
  const total = [...amount.keys()].reduce((sum, rarity) => sum + RARITY_WEIGHT[rarity], 0)
  return new Map(cards.map(({ id, rarity }) => [id, RARITY_WEIGHT[rarity] / total / (amount.get(rarity) ?? 1)]))
}

export function campaignCoins(stage: number): number {
  return RULES.campaignBaseCoins + RULES.campaignStepCoins * (stage - 1)
}
