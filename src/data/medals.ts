import type { GameText } from './text'

export const MEDAL_TIERS = ['bronze', 'prata', 'ouro', 'diamante'] as const
export type MedalTier = (typeof MEDAL_TIERS)[number]

interface MedalGroup {
  readonly name: GameText
  readonly text: GameText
  readonly goals: readonly [number, number, number, number]
}

/** Cada medalha tem quatro níveis. O banco conta e entrega sozinho. */
export const MEDAL_GROUPS = {
  cartas: { name: { pt: 'Colecionador', en: 'Collector' }, text: { pt: 'Cartas diferentes: {goal}', en: 'Different cards: {goal}' }, goals: [25, 60, 120, 200] },
  lendarios: { name: { pt: 'Caça-lendas', en: 'Legend hunter' }, text: { pt: 'Lendários diferentes: {goal}', en: 'Different legendaries: {goal}' }, goals: [1, 4, 8, 14] },
  maximo: { name: { pt: 'Nível máximo', en: 'Max level' }, text: { pt: 'Cartas no nível V: {goal}', en: 'Cards at level V: {goal}' }, goals: [1, 5, 15, 40] },
  especiais: { name: { pt: 'Fora de série', en: 'One of a kind' }, text: { pt: 'Tipos de carta especial: {goal}', en: 'Kinds of special card: {goal}' }, goals: [1, 2, 3, 4] },
  sets: { name: { pt: 'Montadora', en: 'Assembly line' }, text: { pt: 'Sets de peças completos: {goal}', en: 'Complete part sets: {goal}' }, goals: [1, 3, 5, 8] },
  animes: { name: { pt: 'Maratonista', en: 'Binge watcher' }, text: { pt: 'Animes completos: {goal}', en: 'Complete animes: {goal}' }, goals: [1, 3, 7, 14] },
  pacotes: { name: { pt: 'Big bang', en: 'Big bang' }, text: { pt: 'Universos e caixas abertos: {goal}', en: 'Universes and boxes opened: {goal}' }, goals: [10, 50, 200, 1000] },
  vitorias: { name: { pt: 'Punho de aço', en: 'Steel fist' }, text: { pt: 'Vitórias no ranking: {goal}', en: 'Ranked wins: {goal}' }, goals: [5, 25, 100, 500] },
  campanha: { name: { pt: 'Contra a segunda-feira', en: 'Against Monday' }, text: { pt: 'Fases da campanha: {goal}', en: 'Campaign stages: {goal}' }, goals: [1, 4, 7, 10] },
  prestigio: { name: { pt: 'De novo, do zero', en: 'Once more, from the top' }, text: { pt: 'Prestígio: {goal}', en: 'Prestige: {goal}' }, goals: [1, 3, 6, 10] },
  trocas: { name: { pt: 'Bom de papo', en: 'Smooth talker' }, text: { pt: 'Trocas feitas: {goal}', en: 'Trades made: {goal}' }, goals: [1, 10, 50, 200] },
  vendas: { name: { pt: 'Camelô', en: 'Street vendor' }, text: { pt: 'Vendas em leilão: {goal}', en: 'Auction sales: {goal}' }, goals: [1, 10, 50, 200] },
  compras: { name: { pt: 'Quem dá mais', en: 'Going twice' }, text: { pt: 'Leilões vencidos: {goal}', en: 'Auctions won: {goal}' }, goals: [1, 10, 50, 200] },
} as const satisfies Record<string, MedalGroup>

export type MedalStat = keyof typeof MEDAL_GROUPS
export const MEDAL_STATS = Object.keys(MEDAL_GROUPS) as MedalStat[]

export interface Medal {
  readonly id: `${MedalStat}-${MedalTier}`
  readonly stat: MedalStat
  readonly tier: MedalTier
  readonly goal: number
}

export const MEDALS: readonly Medal[] = MEDAL_STATS.flatMap((stat) =>
  MEDAL_TIERS.map((tier, index) => ({ id: `${stat}-${tier}` as const, stat, tier, goal: MEDAL_GROUPS[stat].goals[index] ?? 0 })),
)
export const MEDAL_BY_ID: ReadonlyMap<string, Medal> = new Map(MEDALS.map((medal) => [medal.id, medal]))
