import { parsePartRef } from './sets'
import type { GameText } from './text'

export const KIT_IDS = ['ataque', 'casco', 'energia'] as const
export type KitId = (typeof KIT_IDS)[number]

export interface Kit {
  readonly label: GameText
  /** O que ele melhora. */
  readonly text: GameText
  /** Cor da caixa. */
  readonly color: string
}

/** Kits de ferramentas: cada um melhora para sempre uma carta do tipo dele. O tamanho e o limite estão em RULES. */
export const KITS: Readonly<Record<KitId, Kit>> = {
  ataque: { label: { pt: 'Kit de ataque', en: 'Attack kit' }, text: { pt: 'Uma arma bate mais forte.', en: 'A weapon hits harder.' }, color: '#FF5924' },
  casco: { label: { pt: 'Kit de casco', en: 'Hull kit' }, text: { pt: 'Um tronco aguenta mais dano.', en: 'A torso takes more damage.' }, color: '#53FFDF' },
  energia: { label: { pt: 'Kit de energia', en: 'Energy kit' }, text: { pt: 'Uma cabeça enche a fusão mais rápido.', en: 'A head fills the fusion bar faster.' }, color: '#FFC01C' },
}

export const isKitId = (value: unknown): value is KitId => KIT_IDS.includes(value as KitId)

/** Kit que serve na carta. Null: nenhum serve. */
export function kitFor(kind: 'piloto' | 'peca' | 'arma' | 'coringa', ref: string): KitId | null {
  if (kind === 'arma') return 'ataque'
  const slot = kind === 'peca' ? parsePartRef(ref)?.slot : undefined
  return slot === 'tronco' ? 'casco' : slot === 'cabeca' ? 'energia' : null
}

/** Kit de cada fase da campanha, na primeira vitória dela. O banco usa a mesma ordem. */
export const stageKit = (stage: number): KitId => KIT_IDS[(stage - 1) % KIT_IDS.length] ?? 'ataque'
