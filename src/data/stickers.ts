import type { GameText } from './text'

/** Figurinhas: gritos de quadrinho para responder trocas e conversas. */
export const STICKER_IDS = ['boa', 'fechado', 'hum', 'nem', 'uau', 'valeu', 'kkk', 'socorro', 'bora'] as const
export type StickerId = (typeof STICKER_IDS)[number]

export interface Sticker {
  readonly text: GameText
  readonly color: string
  /** Desenho do balão. */
  readonly shape: 'estouro' | 'balao' | 'nuvem' | 'placa'
}

export const STICKERS: Readonly<Record<StickerId, Sticker>> = {
  boa: { text: { pt: 'BOA!', en: 'NICE!' }, color: '#53ffdf', shape: 'estouro' },
  fechado: { text: { pt: 'FECHADO!', en: 'DEAL!' }, color: '#ffc01c', shape: 'placa' },
  hum: { text: { pt: 'HUM…', en: 'HMM…' }, color: '#fff0d2', shape: 'nuvem' },
  nem: { text: { pt: 'NEM VEM', en: 'NO WAY' }, color: '#ff5924', shape: 'placa' },
  uau: { text: { pt: 'UAU!', en: 'WOW!' }, color: '#ff93d2', shape: 'estouro' },
  valeu: { text: { pt: 'VALEU!', en: 'THANKS!' }, color: '#5bb8ff', shape: 'balao' },
  kkk: { text: { pt: 'KKKK', en: 'HAHA' }, color: '#ffc01c', shape: 'nuvem' },
  socorro: { text: { pt: 'SOCORRO', en: 'HELP' }, color: '#ee7ade', shape: 'balao' },
  bora: { text: { pt: 'BORA!', en: "LET'S GO!" }, color: '#7be08a', shape: 'estouro' },
}

export const isSticker = (value: unknown): value is StickerId => STICKER_IDS.some((id) => id === value)
