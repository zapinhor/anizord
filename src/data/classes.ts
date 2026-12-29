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
  [2707, 'ataque'], // Trunks
  [40881, 'ataque'], // Mikasa
  [127212, 'ataque'], // Yuuji
  // Velocidade
  [305, 'velocidade'], // Sanji
  [45627, 'velocidade'], // Levi
  [129131, 'velocidade'], // Zenitsu
  // Laser
  [85, 'laser'], // Kakashi
  [246, 'laser'], // Goku
  [913, 'laser'], // Vegeta
  // Magia
  [61, 'magia'], // Robin
  [46494, 'magia'], // Armin
  [126071, 'magia'], // Tanjirou
  [127691, 'magia'], // Gojou
  // Maldição
  [14, 'maldicao'], // Itachi
  [2007, 'maldicao'], // Shikamaru
  [126635, 'maldicao'], // Megumi
  [133700, 'maldicao'], // Nobara
  // Cura
  [13767, 'cura'], // Law
  [914, 'cura'], // Piccolo
  [127518, 'cura'], // Nezuko
  // Resistência
  [2093, 'resistencia'], // Gohan
  [40882, 'resistencia'], // Eren
  [130050, 'resistencia'], // Giyuu
  [133704, 'resistencia'], // Nanami
  // Caos
  [17, 'caos'], // Naruto
  [40, 'caos'], // Luffy
  [71121, 'caos'], // Hange
  [129130, 'caos'], // Inosuke
])

export function hasClass(pilotId: number): boolean {
  return CLASS_BY_PILOT_ID.has(pilotId)
}

export function classOf(pilotId: number): ClassId {
  return CLASS_BY_PILOT_ID.get(pilotId) ?? DEFAULT_CLASS
}
