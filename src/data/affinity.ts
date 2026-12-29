import type { SlotId } from './slots'

/** Parte do corpo em que cada piloto rende mais. Id do AniList -> encaixe. */
export const BEST_SLOT_BY_PILOT_ID: ReadonlyMap<number, SlotId> = new Map<number, SlotId>([
  // Cabeça
  [85, 'cabeca'], // Kakashi
  [14, 'cabeca'], // Itachi
  [2007, 'cabeca'], // Shikamaru
  [46494, 'cabeca'], // Armin
  [127691, 'cabeca'], // Gojou
  [71121, 'cabeca'], // Hange
  // Tronco
  [17, 'tronco'], // Naruto
  [40882, 'tronco'], // Eren
  [2093, 'tronco'], // Gohan
  [914, 'tronco'], // Piccolo
  [129130, 'tronco'], // Inosuke
  [130050, 'tronco'], // Giyuu
  // Braço direito
  [13, 'bracoDireito'], // Sasuke
  [62, 'bracoDireito'], // Zoro
  [246, 'bracoDireito'], // Goku
  [126071, 'bracoDireito'], // Tanjirou
  [127212, 'bracoDireito'], // Yuuji
  [2707, 'bracoDireito'], // Trunks
  // Braço esquerdo
  [40, 'bracoEsquerdo'], // Luffy
  [13767, 'bracoEsquerdo'], // Law
  [61, 'bracoEsquerdo'], // Robin
  [913, 'bracoEsquerdo'], // Vegeta
  [126635, 'bracoEsquerdo'], // Megumi
  [133700, 'bracoEsquerdo'], // Nobara
  // Pernas
  [305, 'pernas'], // Sanji
  [45627, 'pernas'], // Levi
  [40881, 'pernas'], // Mikasa
  [129131, 'pernas'], // Zenitsu
  [127518, 'pernas'], // Nezuko
  [133704, 'pernas'], // Nanami
])

export const DEFAULT_BEST_SLOT: SlotId = 'tronco'

export function bestSlotOf(pilotId: number): SlotId {
  return BEST_SLOT_BY_PILOT_ID.get(pilotId) ?? DEFAULT_BEST_SLOT
}
