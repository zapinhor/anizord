import type { GameText } from './text'

export const RARITY_IDS = ['lendario', 'epico', 'raro', 'comum'] as const

export type RarityId = (typeof RARITY_IDS)[number]

export interface RarityInfo {
  readonly label: GameText
  readonly cost: number
  /** Última posição, entre os favoritos do próprio universo, que ainda recebe esta raridade. */
  readonly lastRank: number
}

export const RARITIES: Readonly<Record<RarityId, RarityInfo>> = {
  lendario: { label: { pt: 'Lendário', en: 'Legendary' }, cost: 6, lastRank: 1 },
  epico: { label: { pt: 'Épico', en: 'Epic' }, cost: 4, lastRank: 2 },
  raro: { label: { pt: 'Raro', en: 'Rare' }, cost: 3, lastRank: 3 },
  comum: { label: { pt: 'Comum', en: 'Common' }, cost: 2, lastRank: Number.POSITIVE_INFINITY },
}

/** Raridade pela posição (começa em 1) entre os favoritos do universo. Todo universo tem de tudo. */
export function rarityForRank(rank: number): RarityId {
  if (!Number.isInteger(rank) || rank < 1) {
    throw new RangeError(`Posição inválida no ranking: ${rank}`)
  }
  return RARITY_IDS.find((id) => rank <= RARITIES[id].lastRank) ?? 'comum'
}
