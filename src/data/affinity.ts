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
  [3180, 'cabeca'], // Pain
  [723, 'cabeca'], // Nami
  [309, 'cabeca'], // Chopper
  [1081, 'cabeca'], // Ulquiorra
  [1084, 'cabeca'], // Shinji
  [136070, 'cabeca'], // Shinobu
  [139038, 'cabeca'], // Kanao
  [12659, 'cabeca'], // Rohan
  [8945, 'cabeca'], // Kakyouin
  [133701, 'cabeca'], // Sukuna
  [157115, 'cabeca'], // Toge
  [678, 'cabeca'], // Bulma
  [3694, 'cabeca'], // Freeza
  [89249, 'cabeca'], // Kaminari
  [89897, 'cabeca'], // Jirou
  [4013, 'cabeca'], // Mamoru
  [5407, 'cabeca'], // Luna
  [2827, 'cabeca'], // Chibiusa
  [6672, 'cabeca'], // Robotnik
  [14742, 'cabeca'], // Cosmo
  [143484, 'cabeca'], // V
  [5500, 'cabeca'], // Patty
  [265599, 'cabeca'], // Tokime
  [339150, 'cabeca'], // Sokichi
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
  [2423, 'tronco'], // Jiraiya
  [7, 'tronco'], // Orihime
  [129133, 'tronco'], // Rengoku
  [129132, 'tronco'], // Muzan
  [23277, 'tronco'], // Meruem
  [133699, 'tronco'], // Getou
  [137975, 'tronco'], // Toudou
  [3908, 'tronco'], // Cell
  [1012, 'tronco'], // Majin Boo
  [88907, 'tronco'], // King
  [133835, 'tronco'], // Zombieman
  [89263, 'tronco'], // Boros
  [89243, 'tronco'], // Kirishima
  [14739, 'tronco'], // Cream
  [17655, 'tronco'], // Metal Sonic
  [14764, 'tronco'], // Vector
  [5501, 'tronco'], // Morrison
  [16500, 'tronco'], // Sparda
  [311443, 'tronco'], // Godai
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
  [145, 'bracoDireito'], // Sakura
  [2072, 'bracoDireito'], // Ace
  [727, 'bracoDireito'], // Shanks
  [909, 'bracoDireito'], // Kenpachi
  [907, 'bracoDireito'], // Byakuya
  [136071, 'bracoDireito'], // Tengen
  [29, 'bracoDireito'], // Leorio
  [5833, 'bracoDireito'], // Shizuku
  [57, 'bracoDireito'], // Illumi
  [13045, 'bracoDireito'], // Bucciarati
  [4368, 'bracoDireito'], // Polnareff
  [13084, 'bracoDireito'], // Mista
  [134167, 'bracoDireito'], // Maki
  [157116, 'bracoDireito'], // Chousou
  [2159, 'bracoDireito'], // Kuririn
  [6122, 'bracoDireito'], // Bardock
  [89156, 'bracoDireito'], // Bad
  [89226, 'bracoDireito'], // Shigaraki
  [2875, 'bracoDireito'], // Hotaru
  [2830, 'bracoDireito'], // Haruka
  [2828, 'bracoDireito'], // Setsuna
  [14763, 'bracoDireito'], // Espio
  [265598, 'bracoDireito'], // Akiko
  [18044, 'bracoDireito'], // Daisuke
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
  [1662, 'bracoEsquerdo'], // Gaara
  [1555, 'bracoEsquerdo'], // Hinata
  [724, 'bracoEsquerdo'], // Usopp
  [245, 'bracoEsquerdo'], // Hitsugaya
  [136072, 'bracoEsquerdo'], // Mitsuri
  [3195, 'bracoEsquerdo'], // Feitan
  [14489, 'bracoEsquerdo'], // Netero
  [11222, 'bracoEsquerdo'], // Jolyne
  [12055, 'bracoEsquerdo'], // Kira
  [129571, 'bracoEsquerdo'], // Yuuta
  [81141, 'bracoEsquerdo'], // Bang
  [89898, 'bracoEsquerdo'], // Tokoyami
  [2829, 'bracoEsquerdo'], // Michiru
  [41081, 'bracoEsquerdo'], // Shigeru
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
  [2535, 'pernas'], // Minato
  [306, 'pernas'], // Rock Lee
  [5627, 'pernas'], // Brook
  [16342, 'pernas'], // Hancock
  [1080, 'pernas'], // Grimmjow
  [136069, 'pernas'], // Muichirou
  [12300, 'pernas'], // Neferpitou
  [4318, 'pernas'], // Número 18
  [74167, 'pernas'], // Sonic Velocidade do Som
  [81935, 'pernas'], // Satoru
  [89221, 'pernas'], // Uraraka
  [89223, 'pernas'], // Tsuyu
  [6380, 'pernas'], // Rouge
  [265597, 'pernas'], // Ryuu
])

export const DEFAULT_BEST_SLOT: SlotId = 'tronco'

export function bestSlotOf(pilotId: number): SlotId {
  return BEST_SLOT_BY_PILOT_ID.get(pilotId) ?? DEFAULT_BEST_SLOT
}
