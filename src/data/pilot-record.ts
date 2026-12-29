/** O que é gravado em pilots.json. Nada além disto vem do AniList. */
export interface PilotRecord {
  readonly id: number
  readonly name: string
  readonly favourites: number
  readonly siteUrl: string
  readonly animeId: number
  readonly animeName: string
}

/** Ordem do ranking: mais favoritos primeiro; empate resolvido pelo menor id. */
export function comparePilots(a: PilotRecord, b: PilotRecord): number {
  return b.favourites - a.favourites || a.id - b.id
}
