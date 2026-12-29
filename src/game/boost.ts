import { RULES } from '@/data/economy'
import { BOOST_IDS, PERKS, type BoostId, type Perks } from '@/data/prestige'

/** Bônus de prestígio do robô inteiro, em %. O que é zero fica de fora. */
export type Boost = Partial<Readonly<Record<BoostId, number>>>

const compact = (percentOf: (id: BoostId) => number): Boost =>
  Object.fromEntries(BOOST_IDS.flatMap((id) => (percentOf(id) > 0 ? [[id, percentOf(id)]] : [])))

export const boostOf = (perks: Perks): Boost => compact((id) => (perks[id] ?? 0) * PERKS[id].step)

/** Rival da campanha de quem já recomeçou: fica mais forte por igual. */
export const rivalBoost = (prestige: number): Boost => compact(() => prestige * RULES.prestigeRival)

/** Maior bônus que um robô pode ter: o do jogador completo ou o do último rival. */
const MAX_BOOST = Math.max(RULES.maxPrestige * RULES.prestigeRival, ...BOOST_IDS.map((id) => RULES.perkMax * PERKS[id].step))

/** Lê o bônus de um robô vindo de fora. Null: valor impossível. */
export function readBoost(value: unknown): Boost | null {
  if (value === undefined) return {}
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const entries = Object.entries(value)
  const valid = entries.every(([id, percent]) => BOOST_IDS.includes(id as BoostId) && Number.isInteger(percent) && percent >= 0 && percent <= MAX_BOOST)
  return valid ? compact((id) => (value as Boost)[id] ?? 0) : null
}

export const boosted = (boost: Boost | undefined, id: BoostId): number => 1 + (boost?.[id] ?? 0) / 100
