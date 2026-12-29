export const SLOT_IDS = ['cabeca', 'tronco', 'bracoDireito', 'bracoEsquerdo', 'pernas'] as const

export type SlotId = (typeof SLOT_IDS)[number]

export const SLOT_LABELS: Readonly<Record<SlotId, string>> = {
  cabeca: 'Cabeça',
  tronco: 'Tronco',
  bracoDireito: 'Braço direito',
  bracoEsquerdo: 'Braço esquerdo',
  pernas: 'Pernas',
}
