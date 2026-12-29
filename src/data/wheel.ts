import { RULES } from './economy'
import type { PackRef } from './packs'
import type { GameText } from './text'

type WheelPrizeId = 'devolve' | 'caixa' | 'universo' | 'nada' | 'dobro' | 'brilhante' | 'coringa' | 'especial'

export interface WheelPrize {
  readonly id: WheelPrizeId
  readonly label: GameText
  /** Chance em 1.000. */
  readonly weight: number
  readonly color: string
  readonly prize:
    | { readonly kind: 'nada' | 'brilhante' | 'coringa' | 'especial' }
    | { readonly kind: 'moedas'; readonly amount: number }
    | { readonly kind: 'pacote'; readonly ref: PackRef; readonly amount: number }
}

/**
 * Prêmios da roleta, na ordem em que aparecem na roda. É paga só com moedas do jogo, e as
 * chances ficam à mostra. O banco sorteia: a tela só gira até o que já saiu.
 */
export const WHEEL: readonly WheelPrize[] = [
  { id: 'devolve', weight: 320, color: '#FFF0D2', label: { pt: 'Moedas de volta', en: 'Coins back' }, prize: { kind: 'moedas', amount: RULES.wheelPrice } },
  { id: 'coringa', weight: 25, color: '#53FFDF', label: { pt: 'Coringa', en: 'Joker' }, prize: { kind: 'coringa' } },
  { id: 'caixa', weight: 200, color: '#FFC01C', label: { pt: 'Caixa geral', en: 'General box' }, prize: { kind: 'pacote', ref: { kind: 'peca', pack: 'geral' }, amount: 1 } },
  { id: 'brilhante', weight: 50, color: '#FF93D2', label: { pt: 'Piloto brilhante', en: 'Foil pilot' }, prize: { kind: 'brilhante' } },
  { id: 'nada', weight: 150, color: '#877887', label: { pt: 'Nada', en: 'Nothing' }, prize: { kind: 'nada' } },
  { id: 'dobro', weight: 70, color: '#FF5924', label: { pt: 'O dobro das moedas', en: 'Double the coins' }, prize: { kind: 'moedas', amount: RULES.wheelPrice * 2 } },
  { id: 'universo', weight: 180, color: '#5BB8FF', label: { pt: 'Multiverso', en: 'Multiverse' }, prize: { kind: 'pacote', ref: { kind: 'piloto', pack: 'geral' }, amount: 1 } },
  { id: 'especial', weight: 5, color: '#C45CFF', label: { pt: 'Coringa de especial', en: 'Special joker' }, prize: { kind: 'especial' } },
]

export const WHEEL_TOTAL = WHEEL.reduce((sum, { weight }) => sum + weight, 0)
