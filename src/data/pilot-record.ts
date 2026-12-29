/** O que é gravado em pilots.json. Nada além disto vem do AniList. */
export interface PilotRecord {
  readonly id: number
  readonly name: string
  readonly favourites: number
  readonly siteUrl: string
  /** Endereço da imagem oficial no servidor do AniList. O jogo não guarda cópia dela. */
  readonly image: string
  readonly animeId: number
  readonly animeName: string
  /** Endereço do banner da obra, ou da capa se ela não tem banner. */
  readonly animeImage: string
}

/** Ordem do ranking: mais favoritos primeiro; empate resolvido pelo menor id. */
export function comparePilots(a: PilotRecord, b: PilotRecord): number {
  return b.favourites - a.favourites || a.id - b.id
}
