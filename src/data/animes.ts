export interface AnimeInfo {
  readonly id: number
  /** Nome curto mostrado no jogo. */
  readonly label: string
}

/** Animes consultados no AniList. Mudou aqui, rode "npm run pilots". */
export const ANIMES: readonly AnimeInfo[] = [
  { id: 20, label: 'Naruto' },
  { id: 21, label: 'One Piece' },
  { id: 813, label: 'Dragon Ball Z' },
  { id: 16498, label: 'Attack on Titan' },
  { id: 101922, label: 'Demon Slayer' },
  { id: 113415, label: 'Jujutsu Kaisen' },
]

export const CHARACTERS_PER_ANIME = 5
