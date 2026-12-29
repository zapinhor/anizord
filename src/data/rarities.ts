export const RARITY_IDS = ['lendario', 'epico', 'raro', 'comum'] as const

export type RarityId = (typeof RARITY_IDS)[number]

export interface RarityInfo {
  readonly label: string
  readonly cost: number
  /** Última posição do ranking de favoritos que ainda recebe esta raridade. */
  readonly lastRank: number
}

export const RARITIES: Readonly<Record<RarityId, RarityInfo>> = {
  lendario: { label: 'Lendário', cost: 6, lastRank: 4 },
  epico: { label: 'Épico', cost: 4, lastRank: 11 },
  raro: { label: 'Raro', cost: 3, lastRank: 20 },
  comum: { label: 'Comum', cost: 2, lastRank: Number.POSITIVE_INFINITY },
}

/** Raridade pela posição (começa em 1) no ranking de favoritos. */
export function rarityForRank(rank: number): RarityId {
  if (!Number.isInteger(rank) || rank < 1) {
    throw new RangeError(`Posição inválida no ranking: ${rank}`)
  }
  return RARITY_IDS.find((id) => rank <= RARITIES[id].lastRank) ?? 'comum'
}
