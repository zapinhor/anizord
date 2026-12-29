import type { GameText } from '@/data/text'

/** Textos das telas. Os textos das regras ficam junto dos dados, em src/data. */
export const UI = {
  language: { pt: 'Idioma', en: 'Language' },
  pilotsIntro: {
    pt: '{count} pilotos, ordenados pelos favoritos no AniList.',
    en: '{count} pilots, sorted by favorites on AniList.',
  },
  rank: { pt: 'nº {rank}', en: 'no. {rank}' },
  cost: { pt: 'custo {cost}', en: 'cost {cost}' },
  favourites: { pt: '{count} favoritos no AniList', en: '{count} favorites on AniList' },
  fanProject: {
    pt: 'Projeto de fã, sem ligação com os donos das obras. Dados do',
    en: 'Fan project, not affiliated with the owners of the works. Data from',
  },
} as const satisfies Record<string, GameText>
