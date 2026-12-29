export interface AnimeInfo {
  /** Id da obra no AniList. */
  readonly id: number
  /** Nome curto mostrado no jogo. */
  readonly label: string
  /**
   * Ids dos personagens, quando os principais estão espalhados por várias obras
   * da franquia. Sem isto, entram os mais favoritados da obra acima.
   */
  readonly characters?: readonly number[]
}

/** Universos consultados no AniList. Mudou aqui, rode "npm run pilots" e "npm run db:catalog". */
export const ANIMES: readonly AnimeInfo[] = [
  { id: 20, label: 'Naruto' },
  { id: 21, label: 'One Piece' },
  { id: 269, label: 'Bleach' },
  { id: 101922, label: 'Demon Slayer' },
  { id: 11061, label: 'Hunter x Hunter' },
  { id: 14719, label: "JoJo's Bizarre Adventure", characters: [6356, 4003, 4004, 13085, 10529] },
  { id: 113415, label: 'Jujutsu Kaisen' },
  { id: 813, label: 'Dragon Ball Z' },
  { id: 21087, label: 'One Punch Man' },
  { id: 21459, label: 'My Hero Academia' },
  { id: 530, label: 'Sailor Moon' },
  { id: 1816, label: 'Sonic' },
  { id: 1726, label: 'Devil May Cry', characters: [2880, 12359, 3521, 143335, 2883] },
  { id: 34751, label: 'Kamen Rider', characters: [218641, 218642, 12291, 18032, 7805] },
]

export const CHARACTERS_PER_ANIME = 5
