import type { GameText } from './text'

export const SLOT_IDS = ['cabeca', 'tronco', 'bracoDireito', 'bracoEsquerdo', 'pernas'] as const

export type SlotId = (typeof SLOT_IDS)[number]

export const SLOT_LABELS: Readonly<Record<SlotId, GameText>> = {
  cabeca: { pt: 'Cabeça', en: 'Head' },
  tronco: { pt: 'Tronco', en: 'Torso' },
  bracoDireito: { pt: 'Braço direito', en: 'Right arm' },
  bracoEsquerdo: { pt: 'Braço esquerdo', en: 'Left arm' },
  pernas: { pt: 'Pernas', en: 'Legs' },
}
