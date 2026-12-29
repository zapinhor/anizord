import type { SetId } from './sets'
import type { GameText } from './text'

export const EDITION_IDS = ['aurora', 'blindada', 'magma', 'eclipse'] as const
export type EditionId = (typeof EDITION_IDS)[number]

export interface Edition {
  readonly label: GameText
  /** Grito da cena quando ela aparece. */
  readonly stamp: GameText
  /** Único nível de carta que o coringa dela aceita. Na luta, a especial vale esse nível. */
  readonly level: number
  /** Renda própria por ciclo, igual para qualquer raridade. */
  readonly pilotIncome: number
  readonly partIncome: number
  readonly color: string
}

/**
 * Cartas especiais: não têm nível, têm arte, moldura e renda próprias. Cada uma nasce da
 * fusão de uma carta do nível certo com o coringa daquela especial.
 * O banco recebe estes números por "npm run db:catalog", e é ele quem cobra e paga.
 */
export const EDITIONS: Readonly<Record<EditionId, Edition>> = {
  aurora: { label: { pt: 'Aurora', en: 'Aurora' }, stamp: { pt: 'Aurora!', en: 'Aurora!' }, level: 3, pilotIncome: 30, partIncome: 10, color: '#4FE3B0' },
  blindada: { label: { pt: 'Blindada', en: 'Ironclad' }, stamp: { pt: 'Blindada!', en: 'Ironclad!' }, level: 4, pilotIncome: 60, partIncome: 20, color: '#A9BDD6' },
  magma: { label: { pt: 'Magma', en: 'Magma' }, stamp: { pt: 'Magma!', en: 'Magma!' }, level: 5, pilotIncome: 90, partIncome: 30, color: '#FF7A1F' },
  eclipse: { label: { pt: 'Eclipse', en: 'Eclipse' }, stamp: { pt: 'Eclipse!', en: 'Eclipse!' }, level: 5, pilotIncome: 120, partIncome: 40, color: '#C45CFF' },
}

export function isEdition(value: unknown): value is EditionId {
  return EDITION_IDS.some((id) => id === value)
}

/** Pintura de uma peça: a do set ou a de uma especial. */
export type Skin = SetId | `${SetId}@${EditionId}`

export const skinOf = (set: SetId, edition?: EditionId | null): Skin => (edition ? `${set}@${edition}` : set)

export function parseSkin(skin: Skin): { readonly set: SetId; readonly edition: EditionId | null } {
  const [set, edition] = skin.split('@') as [SetId, EditionId | undefined]
  return { set, edition: edition ?? null }
}
