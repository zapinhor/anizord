export interface AnimeInfo {
  /** Id da obra no AniList. */
  readonly id: number
  /** Nome curto mostrado no jogo. */
  readonly label: string
  /** Ids dos personagens no AniList. A ordem não importa: a raridade sai dos favoritos. */
  readonly characters: readonly number[]
}

/** Universos consultados no AniList. Mudou aqui, rode "npm run pilots" e "npm run db:catalog". */
export const ANIMES: readonly AnimeInfo[] = [
  { id: 20, label: 'Naruto', characters: [14, 85, 17, 13, 2007, 1662, 2423, 1555, 2535, 3180, 306, 145] },
  { id: 21, label: 'One Piece', characters: [40, 62, 61, 305, 13767, 723, 309, 2072, 724, 727, 5627, 16342] },
  { id: 269, label: 'Bleach', characters: [5, 210, 6, 1086, 908, 909, 1081, 1080, 7, 245, 907, 1084] },
  { id: 101922, label: 'Demon Slayer', characters: [126071, 127518, 129130, 129131, 130050, 129133, 136070, 136071, 136072, 139038, 136069, 129132] },
  { id: 11061, label: 'Hunter x Hunter', characters: [27, 28, 30, 31, 58, 23277, 29, 3195, 14489, 5833, 12300, 57] },
  { id: 14719, label: "JoJo's Bizarre Adventure", characters: [6356, 4003, 4004, 13085, 10529, 11222, 12055, 12659, 13045, 8945, 4368, 13084] },
  { id: 113415, label: 'Jujutsu Kaisen', characters: [127691, 127212, 126635, 133704, 133700, 134167, 129571, 133701, 157115, 133699, 137975, 157116] },
  { id: 813, label: 'Dragon Ball Z', characters: [246, 913, 2707, 2093, 914, 678, 3694, 4318, 3908, 2159, 6122, 1012] },
  { id: 21087, label: 'One Punch Man', characters: [73935, 81929, 89277, 73979, 81931, 74167, 81935, 88907, 89156, 81141, 133835, 89263] },
  { id: 21459, label: 'My Hero Academia', characters: [89220, 88892, 89028, 89225, 89224, 89243, 89221, 89226, 89249, 89223, 89897, 89898] },
  { id: 530, label: 'Sailor Moon', characters: [2030, 2367, 2825, 2826, 2366, 2875, 2830, 4013, 2829, 5407, 2827, 2828] },
  { id: 1816, label: 'Sonic', characters: [2882, 6379, 6377, 6378, 5507, 6380, 6672, 14739, 17655, 14742, 14764, 14763] },
  { id: 1726, label: 'Devil May Cry', characters: [2880, 12359, 3521, 143335, 2883, 143484, 5500, 5501, 16500] },
  { id: 34751, label: 'Kamen Rider', characters: [218641, 218642, 12291, 18032, 7805, 265599, 265597, 265598, 339150, 18044, 311443, 41081] },
]
