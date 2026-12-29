import type { GameText } from './text'

/** Melhorias que entram na luta. */
export const BOOST_IDS = ['mao', 'costas', 'base', 'casco', 'energia'] as const
export type BoostId = (typeof BOOST_IDS)[number]
export const PERK_IDS = [...BOOST_IDS, 'renda', 'premio'] as const
export type PerkId = (typeof PERK_IDS)[number]

export interface Perk {
  readonly label: GameText
  readonly text: GameText
  /** % a mais por nível. */
  readonly step: number
}

/** Árvore do prestígio. Cada ponto sobe um nível, e o bônus vale para sempre. */
export const PERKS: Readonly<Record<PerkId, Perk>> = {
  mao: { label: { pt: 'Mãos pesadas', en: 'Heavy hands' }, text: { pt: 'Força das armas das mãos', en: 'Hand weapon power' }, step: 2 },
  costas: { label: { pt: 'Costas quentes', en: 'Hot back' }, text: { pt: 'Força da arma das costas', en: 'Back weapon power' }, step: 2 },
  base: { label: { pt: 'Pé firme', en: 'Firm footing' }, text: { pt: 'Força da arma da base', en: 'Base weapon power' }, step: 2 },
  casco: { label: { pt: 'Lataria dupla', en: 'Double plating' }, text: { pt: 'Casco do robô', en: 'Mecha hull' }, step: 2 },
  energia: { label: { pt: 'Bateria turbinada', en: 'Overcharged battery' }, text: { pt: 'Velocidade da barra de fusão', en: 'Fusion bar speed' }, step: 4 },
  renda: { label: { pt: 'Cofrinho', en: 'Piggy bank' }, text: { pt: 'Moedas de cada ciclo', en: 'Coins from each cycle' }, step: 4 },
  premio: { label: { pt: 'Cachê de estrela', en: 'Star fee' }, text: { pt: 'Moedas de cada luta', en: 'Coins from each fight' }, step: 10 },
}

export type Perks = Partial<Readonly<Record<PerkId, number>>>
