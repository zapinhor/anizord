import type { GameText } from '@/data/text'

export const EDITION = {
  lv: { pt: 'NV', en: 'LV' },
  fits: { pt: 'Funde com nível {level}', en: 'Fuses with level {level}' },
  joker: { pt: 'Coringa {name}', en: '{name} joker' },
  jokerText: {
    pt: 'Funde com uma carta de nível {level}, piloto, peça ou arma, e ela vira a especial {name}. Renda própria: {pilot} por ciclo no piloto e {part} na peça ou na arma.',
    en: 'Fuses with a level {level} card, pilot, part or weapon, and turns it into the {name} special. Its own income: {pilot} per cycle for a pilot, {part} for a part or weapon.',
  },
  note: {
    pt: 'Especial {name}: não tem nível e não funde de novo. Rende por conta própria, além da sua melhor carta comum, e luta com a força do nível {level}.',
    en: '{name} special: it has no level and cannot be fused again. It earns on its own, on top of your best regular card, and fights with level {level} strength.',
  },
  finish: { pt: 'Acabamento', en: 'Finish' },
  regular: { pt: 'Comum', en: 'Regular' },
} as const satisfies Record<string, GameText>
