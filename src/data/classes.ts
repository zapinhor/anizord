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
  // Velocidade
  [305, 'velocidade'], // Sanji
  [908, 'velocidade'], // Yoruichi
  [129131, 'velocidade'], // Zenitsu
  [27, 'velocidade'], // Killua
  [89028, 'velocidade'], // Midoriya
  [2882, 'velocidade'], // Sonic
  [12359, 'velocidade'], // Vergil
  [12291, 'velocidade'], // Hongo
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
  // Magia
  [61, 'magia'], // Robin
  [6, 'magia'], // Rukia
  [126071, 'magia'], // Tanjirou
  [127691, 'magia'], // Gojou
  [81929, 'magia'], // Tatsumaki
  [81931, 'magia'], // Fubuki
  [89220, 'magia'], // Todoroki
  [2367, 'magia'], // Rei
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
  // Caos
  [17, 'caos'], // Naruto
  [40, 'caos'], // Luffy
  [210, 'caos'], // Urahara
  [129130, 'caos'], // Inosuke
  [31, 'caos'], // Hisoka
  [6356, 'caos'], // Joseph
  [88892, 'caos'], // Bakugou
  [218641, 'caos'], // Shoutarou
])

export function hasClass(pilotId: number): boolean {
  return CLASS_BY_PILOT_ID.has(pilotId)
}

export function classOf(pilotId: number): ClassId {
  return CLASS_BY_PILOT_ID.get(pilotId) ?? DEFAULT_CLASS
}
