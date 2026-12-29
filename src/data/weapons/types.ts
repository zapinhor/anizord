import type { ClassId } from '../classes'
import type { RarityId } from '../rarities'
import type { SetId } from '../sets'
import type { SlotId } from '../slots'
import type { GameText } from '../text'

/** Onde a arma se prende. As duas mãos aceitam qualquer arma de mão. */
export const MOUNT_IDS = ['mao', 'costas', 'base'] as const
export type MountId = (typeof MOUNT_IDS)[number]

/** Encaixes do robô que levam arma. Quem opera é o piloto dali: a das costas fica com a cabeça, e a da base, com as pernas. */
export const WEAPON_SLOTS = ['bracoDireito', 'bracoEsquerdo', 'cabeca', 'pernas'] as const satisfies readonly SlotId[]
export type WeaponSlot = (typeof WEAPON_SLOTS)[number]

export const MOUNT_OF: Readonly<Record<WeaponSlot, MountId>> = { bracoDireito: 'mao', bracoEsquerdo: 'mao', cabeca: 'costas', pernas: 'base' }

/**
 * Como a arma age. Cada uma trabalha sozinha, no próprio relógio.
 * - golpe, estocada: arma, bate uma vez e recolhe.
 * - giro: nunca para de girar e acerta a cada volta, se alcançar.
 * - contato, jato: fere sem parar quem estiver ao alcance.
 * - tiro: projétil que viaja até o rival. - arco: projétil que cai por cima do escudo.
 * - feixe: acerta na hora.
 * - pulso: onda em volta do robô, para ajudar a si ou atrapalhar o rival.
 * - passiva: só muda números do robô, ou é um escudo.
 */
export type WeaponMotion = 'golpe' | 'estocada' | 'giro' | 'contato' | 'jato' | 'tiro' | 'arco' | 'feixe' | 'pulso' | 'passiva'

interface Timed {
  readonly amount: number
  readonly seconds: number
}

export interface WeaponInfo {
  readonly label: GameText
  /** O que ela faz, em uma frase. */
  readonly text: GameText
  readonly mount: MountId
  readonly rarity: RarityId
  /** Quanto ocupa da carga do robô. */
  readonly weight: number
  /** Pilotos deste poder rendem mais com ela. */
  readonly power: ClassId
  /** Tinta do desenho. Com um tronco deste conjunto, a arma rende mais. */
  readonly paint: SetId
  readonly motion: WeaponMotion
  /** Dano de cada acerto. */
  readonly damage: number
  /** Segundos entre um uso e o próximo. */
  readonly every: number
  /** Distância máxima entre os robôs, em metros. Encostados, eles ficam a 1. */
  readonly reach: number
  /** Segundos de preparo antes de acertar. */
  readonly wind?: number
  /** Tiros ou acertos seguidos de cada uso. */
  readonly shots?: number
  /** Metros por segundo do projétil. */
  readonly flight?: number
  /** Primeiro uso, em segundos. Sem isto, sai logo. */
  readonly first?: number
  /** Passa por cima do escudo. */
  readonly pierce?: boolean
  /** Multiplica o dano com os robôs encostados. */
  readonly close?: number
  readonly burn?: { readonly damage: number; readonly seconds: number }
  readonly drain?: number
  readonly weaken?: Timed
  /** Deixa as armas do rival mais lentas. */
  readonly chill?: Timed
  /** Estraga a mira do rival. */
  readonly blind?: Timed
  readonly stun?: number
  /** Derruba o rival no chão por estes segundos. */
  readonly topple?: number
  /** Metros que o rival é jogado para trás. Negativo puxa. */
  readonly knock?: number
  /** Metros que o tiro empurra quem atirou para trás. */
  readonly recoil?: number
  /** Fração da vida máxima recuperada por uso. */
  readonly heal?: number
  readonly guard?: Timed
  readonly shield?: { readonly block: number; readonly hp: number; readonly reflect?: number }
  readonly passive?: {
    readonly push?: number
    readonly speed?: number
    readonly reduction?: number
    /** Não cai e quase não sai do lugar. */
    readonly steady?: boolean
    /** Chance de desviar tiros e projéteis em arco. */
    readonly deflect?: number
    /** Dano cada vez que os robôs se chocam. */
    readonly ram?: number
    /** Segundos do começo da luta em que o robô anda para trás, para brigar de longe. */
    readonly retreat?: number
  }
}
