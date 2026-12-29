import type { SlotId } from './slots'

/** Parte do corpo em que cada piloto rende mais. Id do AniList -> encaixe. */
export const BEST_SLOT_BY_PILOT_ID: ReadonlyMap<number, SlotId> = new Map<number, SlotId>([
  // Cabeça
  [85, 'cabeca'], // Kakashi
  [14, 'cabeca'], // Itachi
  [2007, 'cabeca'], // Shikamaru
  [210, 'cabeca'], // Urahara
  [1086, 'cabeca'], // Aizen
  [58, 'cabeca'], // Chrollo
  [28, 'cabeca'], // Kurapika
  [127691, 'cabeca'], // Gojou
  [81929, 'cabeca'], // Tatsumaki
  [89225, 'cabeca'], // Aizawa
  [2366, 'cabeca'], // Ami
  [6377, 'cabeca'], // Tails
  [218642, 'cabeca'], // Phillip
  [6356, 'cabeca'], // Joseph
  // Tronco
  [17, 'tronco'], // Naruto
  [2093, 'tronco'], // Gohan
  [914, 'tronco'], // Piccolo
  [129130, 'tronco'], // Inosuke
  [130050, 'tronco'], // Giyuu
  [4004, 'tronco'], // Dio
  [10529, 'tronco'], // Giorno
  [73979, 'tronco'], // Genos
  [89224, 'tronco'], // All Might
  [2825, 'tronco'], // Makoto
  [2030, 'tronco'], // Usagi
  [18032, 'tronco'], // Ichimonji
  [218641, 'tronco'], // Shoutarou
  [3521, 'tronco'], // Lady
  // Braço direito
  [13, 'bracoDireito'], // Sasuke
  [62, 'bracoDireito'], // Zoro
  [246, 'bracoDireito'], // Goku
  [126071, 'bracoDireito'], // Tanjirou
  [127212, 'bracoDireito'], // Yuuji
  [2707, 'bracoDireito'], // Trunks
  [5, 'bracoDireito'], // Ichigo
  [30, 'bracoDireito'], // Gon
  [4003, 'bracoDireito'], // Joutarou
  [73935, 'bracoDireito'], // Saitama
  [88892, 'bracoDireito'], // Bakugou
  [6378, 'bracoDireito'], // Knuckles
  [2880, 'bracoDireito'], // Dante
  [5507, 'bracoDireito'], // Amy
  // Braço esquerdo
  [40, 'bracoEsquerdo'], // Luffy
  [13767, 'bracoEsquerdo'], // Law
  [61, 'bracoEsquerdo'], // Robin
  [913, 'bracoEsquerdo'], // Vegeta
  [126635, 'bracoEsquerdo'], // Megumi
  [133700, 'bracoEsquerdo'], // Nobara
  [6, 'bracoEsquerdo'], // Rukia
  [31, 'bracoEsquerdo'], // Hisoka
  [13085, 'bracoEsquerdo'], // Jousuke
  [81931, 'bracoEsquerdo'], // Fubuki
  [89220, 'bracoEsquerdo'], // Todoroki
  [2367, 'bracoEsquerdo'], // Rei
  [143335, 'bracoEsquerdo'], // Nero
  [2883, 'bracoEsquerdo'], // Trish
  // Pernas
  [305, 'pernas'], // Sanji
  [129131, 'pernas'], // Zenitsu
  [127518, 'pernas'], // Nezuko
  [133704, 'pernas'], // Nanami
  [908, 'pernas'], // Yoruichi
  [27, 'pernas'], // Killua
  [89277, 'pernas'], // Garou
  [89028, 'pernas'], // Midoriya
  [2826, 'pernas'], // Minako
  [2882, 'pernas'], // Sonic
  [6379, 'pernas'], // Shadow
  [12359, 'pernas'], // Vergil
  [12291, 'pernas'], // Hongo
  [7805, 'pernas'], // Kotarou
])

export const DEFAULT_BEST_SLOT: SlotId = 'tronco'

export function bestSlotOf(pilotId: number): SlotId {
  return BEST_SLOT_BY_PILOT_ID.get(pilotId) ?? DEFAULT_BEST_SLOT
}
