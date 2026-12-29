import type { GameText } from './text'

export const CLASS_IDS = [
  'ataque',
  'velocidade',
  'laser',
  'magia',
  'maldicao',
  'cura',
  'resistencia',
  'caos',
] as const

export type ClassId = (typeof CLASS_IDS)[number]

export interface ClassInfo {
  readonly label: GameText
  readonly description: GameText
}

export const CLASSES: Readonly<Record<ClassId, ClassInfo>> = {
  ataque: { label: { pt: 'Ataque', en: 'Attack' }, description: { pt: 'Dano alto', en: 'High damage' } },
  velocidade: { label: { pt: 'Velocidade', en: 'Speed' }, description: { pt: 'Golpes rápidos e esquiva', en: 'Fast hits and dodging' } },
  laser: { label: { pt: 'Laser', en: 'Laser' }, description: { pt: 'Longo alcance', en: 'Long range' } },
  magia: { label: { pt: 'Magia', en: 'Magic' }, description: { pt: 'Dano em área', en: 'Area damage' } },
  maldicao: { label: { pt: 'Maldição', en: 'Curse' }, description: { pt: 'Dano contínuo', en: 'Damage over time' } },
  cura: { label: { pt: 'Cura', en: 'Healing' }, description: { pt: 'Recupera vida', en: 'Recovers health' } },
  resistencia: { label: { pt: 'Resistência', en: 'Toughness' }, description: { pt: 'Reduz dano', en: 'Reduces damage' } },
  caos: { label: { pt: 'Caos', en: 'Chaos' }, description: { pt: 'Efeito aleatório', en: 'Random effect' } },
}

/** Classe de quem ainda não foi classificado na tabela abaixo. */
export const DEFAULT_CLASS: ClassId = 'ataque'

/** Tabela manual: id do personagem no AniList -> classe. */
export const CLASS_BY_PILOT_ID: ReadonlyMap<number, ClassId> = new Map<number, ClassId>([
  // Ataque
  [13, 'ataque'], // Sasuke
  [62, 'ataque'], // Zoro
  [5, 'ataque'], // Ichigo
  [30, 'ataque'], // Gon
  [127212, 'ataque'], // Yuuji
  [2707, 'ataque'], // Trunks
  [73935, 'ataque'], // Saitama
  [5507, 'ataque'], // Amy
  [2880, 'ataque'], // Dante
  [306, 'ataque'], // Rock Lee
  [727, 'ataque'], // Shanks
  [909, 'ataque'], // Kenpachi
  [129133, 'ataque'], // Rengoku
  [11222, 'ataque'], // Jolyne
  [134167, 'ataque'], // Maki
  [6122, 'ataque'], // Bardock
  [89156, 'ataque'], // Bad
  [16500, 'ataque'], // Sparda
  [18044, 'ataque'], // Daisuke
  // Velocidade
  [305, 'velocidade'], // Sanji
  [908, 'velocidade'], // Yoruichi
  [129131, 'velocidade'], // Zenitsu
  [27, 'velocidade'], // Killua
  [89028, 'velocidade'], // Midoriya
  [2882, 'velocidade'], // Sonic
  [12359, 'velocidade'], // Vergil
  [12291, 'velocidade'], // Hongo
  [2535, 'velocidade'], // Minato
  [5627, 'velocidade'], // Brook
  [1080, 'velocidade'], // Grimmjow
  [136072, 'velocidade'], // Mitsuri
  [139038, 'velocidade'], // Kanao
  [13045, 'velocidade'], // Bucciarati
  [4368, 'velocidade'], // Polnareff
  [4318, 'velocidade'], // Número 18
  [74167, 'velocidade'], // Sonic Velocidade do Som
  [89223, 'velocidade'], // Tsuyu
  [2830, 'velocidade'], // Haruka
  [6380, 'velocidade'], // Rouge
  [265597, 'velocidade'], // Ryuu
  // Laser
  [85, 'laser'], // Kakashi
  [246, 'laser'], // Goku
  [913, 'laser'], // Vegeta
  [73979, 'laser'], // Genos
  [2826, 'laser'], // Minako
  [6379, 'laser'], // Shadow
  [6377, 'laser'], // Tails
  [3521, 'laser'], // Lady
  [2883, 'laser'], // Trish
  [2072, 'laser'], // Ace
  [724, 'laser'], // Usopp
  [1081, 'laser'], // Ulquiorra
  [8945, 'laser'], // Kakyouin
  [13084, 'laser'], // Mista
  [157115, 'laser'], // Toge
  [157116, 'laser'], // Chousou
  [3694, 'laser'], // Freeza
  [2159, 'laser'], // Kuririn
  [89263, 'laser'], // Boros
  [89249, 'laser'], // Kaminari
  [2828, 'laser'], // Setsuna
  [17655, 'laser'], // Metal Sonic
  [41081, 'laser'], // Shigeru
  // Magia
  [61, 'magia'], // Robin
  [6, 'magia'], // Rukia
  [126071, 'magia'], // Tanjirou
  [127691, 'magia'], // Gojou
  [81929, 'magia'], // Tatsumaki
  [81931, 'magia'], // Fubuki
  [89220, 'magia'], // Todoroki
  [2367, 'magia'], // Rei
  [2423, 'magia'], // Jiraiya
  [723, 'magia'], // Nami
  [245, 'magia'], // Hitsugaya
  [907, 'magia'], // Byakuya
  [136069, 'magia'], // Muichirou
  [14489, 'magia'], // Netero
  [12659, 'magia'], // Rohan
  [89221, 'magia'], // Uraraka
  [2829, 'magia'], // Michiru
  [14742, 'magia'], // Cosmo
  [265599, 'magia'], // Tokime
  // Maldição
  [14, 'maldicao'], // Itachi
  [2007, 'maldicao'], // Shikamaru
  [1086, 'maldicao'], // Aizen
  [58, 'maldicao'], // Chrollo
  [4004, 'maldicao'], // Dio
  [126635, 'maldicao'], // Megumi
  [133700, 'maldicao'], // Nobara
  [89225, 'maldicao'], // Aizawa
  [7805, 'maldicao'], // Kotarou
  [3180, 'maldicao'], // Pain
  [16342, 'maldicao'], // Hancock
  [136070, 'maldicao'], // Shinobu
  [129132, 'maldicao'], // Muzan
  [3195, 'maldicao'], // Feitan
  [57, 'maldicao'], // Illumi
  [133701, 'maldicao'], // Sukuna
  [133699, 'maldicao'], // Getou
  [89226, 'maldicao'], // Shigaraki
  [89898, 'maldicao'], // Tokoyami
  [2875, 'maldicao'], // Hotaru
  [14763, 'maldicao'], // Espio
  [143484, 'maldicao'], // V
  [339150, 'maldicao'], // Sokichi
  // Cura
  [13767, 'cura'], // Law
  [127518, 'cura'], // Nezuko
  [28, 'cura'], // Kurapika
  [13085, 'cura'], // Jousuke
  [10529, 'cura'], // Giorno
  [914, 'cura'], // Piccolo
  [2030, 'cura'], // Usagi
  [2366, 'cura'], // Ami
  [218642, 'cura'], // Phillip
  [1555, 'cura'], // Hinata
  [145, 'cura'], // Sakura
  [309, 'cura'], // Chopper
  [7, 'cura'], // Orihime
  [29, 'cura'], // Leorio
  [12300, 'cura'], // Neferpitou
  [129571, 'cura'], // Yuuta
  [678, 'cura'], // Bulma
  [3908, 'cura'], // Cell
  [133835, 'cura'], // Zombieman
  [2827, 'cura'], // Chibiusa
  [14739, 'cura'], // Cream
  [5500, 'cura'], // Patty
  // Resistência
  [130050, 'resistencia'], // Giyuu
  [4003, 'resistencia'], // Joutarou
  [133704, 'resistencia'], // Nanami
  [2093, 'resistencia'], // Gohan
  [89277, 'resistencia'], // Garou
  [89224, 'resistencia'], // All Might
  [2825, 'resistencia'], // Makoto
  [6378, 'resistencia'], // Knuckles
  [143335, 'resistencia'], // Nero
  [18032, 'resistencia'], // Ichimonji
  [218641, 'resistencia'], // Shoutarou
  [1662, 'resistencia'], // Gaara
  [23277, 'resistencia'], // Meruem
  [137975, 'resistencia'], // Toudou
  [81935, 'resistencia'], // Satoru
  [81141, 'resistencia'], // Bang
  [89243, 'resistencia'], // Kirishima
  [4013, 'resistencia'], // Mamoru
  [14764, 'resistencia'], // Vector
  [311443, 'resistencia'], // Godai
  // Caos
  [17, 'caos'], // Naruto
  [40, 'caos'], // Luffy
  [210, 'caos'], // Urahara
  [129130, 'caos'], // Inosuke
  [31, 'caos'], // Hisoka
  [6356, 'caos'], // Joseph
  [88892, 'caos'], // Bakugou
  [1084, 'caos'], // Shinji
  [136071, 'caos'], // Tengen
  [5833, 'caos'], // Shizuku
  [12055, 'caos'], // Kira
  [1012, 'caos'], // Majin Boo
  [88907, 'caos'], // King
  [89897, 'caos'], // Jirou
  [5407, 'caos'], // Luna
  [6672, 'caos'], // Robotnik
  [5501, 'caos'], // Morrison
  [265598, 'caos'], // Akiko
])

export function hasClass(pilotId: number): boolean {
  return CLASS_BY_PILOT_ID.has(pilotId)
}

export function classOf(pilotId: number): ClassId {
  return CLASS_BY_PILOT_ID.get(pilotId) ?? DEFAULT_CLASS
}
