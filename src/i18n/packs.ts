import type { GameText } from '@/data/text'

export const PACKS = {
  skip: { pt: 'Pular', en: 'Skip' },
  opening: { pt: 'Abrindo…', en: 'Opening…' },
  result: { pt: 'Saiu: {names}', en: 'You got: {names}' },
  bang: { pt: 'BIG BANG!', en: 'BIG BANG!' },
  clang: { pt: 'CLANG!', en: 'CLANG!' },
  fused: { pt: 'KRAK!', en: 'KRAK!' },
  swapped: { pt: 'TROCA!', en: 'TRADE!' },
  epico: { pt: 'Épico!', en: 'Epic!' },
  lendario: { pt: 'Lendário!', en: 'Legendary!' },
  brilhante: { pt: 'Brilhante!', en: 'Foil!' },
  coringa: { pt: 'Coringa!', en: 'Joker!' },
  special: { pt: 'Brilhante', en: 'Foil' },
  specialNote: { pt: 'Carta brilhante: arte laminada e {count} vezes a renda. Fundida com outra brilhante, continua brilhante; com uma comum, vai a sorteio.', en: 'Foil card: shiny art and {count} times the income. Fused with another foil it stays foil; with a regular card it is a roll.' },
  joker: { pt: 'Coringa', en: 'Joker' },
  jokerText: { pt: 'Vale como cópia de qualquer carta comum na fusão.', en: 'Counts as a copy of any regular card when fusing.' },
  jokerShort: { pt: 'Vale uma cópia', en: 'Counts as a copy' },
  jokerRule: { pt: 'Para subir uma carta, use tantos coringas quanto o nível dela: 1 no nível 1, 2 no nível 2, até o nível {max}.', en: 'To level a card up, use as many jokers as its level: 1 at level 1, 2 at level 2, up to level {max}.' },
  extras: {
    pt: 'Sempre vêm {base} cartas. Em {percent}% das vezes vêm uma ou mais extras: cada uma é brilhante ({special}%), coringa ({joker}%) ou coringa de especial: {editions}.',
    en: 'There are always {base} cards. {percent}% of the time one or more extras come along: each is a foil ({special}%), a joker ({joker}%) or a special joker: {editions}.',
  },
  sound: { pt: 'Som', en: 'Sound' },
  soundOn: { pt: 'ligado', en: 'on' },
  soundOff: { pt: 'desligado', en: 'off' },
} as const satisfies Record<string, GameText>
