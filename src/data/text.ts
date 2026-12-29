export const LANGS = ['pt', 'en'] as const

export type Lang = (typeof LANGS)[number]

/** Todo texto do jogo tem as duas versões. O compilador acusa se faltar uma. */
export type GameText = Readonly<Record<Lang, string>>
