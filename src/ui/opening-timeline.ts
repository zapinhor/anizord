import { RARITY_IDS, type RarityId } from '@/data/rarities'

/** De onde os itens saem: universo de pilotos, caixa de peças, itens que se fundem ou troca com outro jogador. */
export type OpeningKind = 'universo' | 'caixa' | 'fusao' | 'troca'

export type Beat =
  | { readonly at: number; readonly kind: 'cair' | 'carregar' | 'segurar' | 'romper' | 'sair' | 'fim' }
  | { readonly at: number; readonly kind: 'virar'; readonly index: number }

/** Milissegundos de cada momento. */
export const LENGTH = {
  /** Na troca, dá tempo de ler as cartas dos dois lados. */
  cair: { universo: 620, caixa: 480, fusao: 480, troca: 1700 },
  carregar: { universo: 1450, caixa: 1050, fusao: 1500, troca: 1500 },
  /** Silêncio curto antes do estouro. É ele que dá o peso. */
  segurar: 70,
  romper: 420,
  sair: 420,
  /** Atraso entre um pacote e outro, quando caem vários. */
  cairCadaPacote: 130,
  fim: 250,
} as const

/** Tempo que a cena espera em cada carta virada. */
export const HOLD: Readonly<Record<RarityId, number>> = { comum: 430, raro: 560, epico: 950, lendario: 1500 }
/** O mesmo com vários pacotes abertos juntos: as comuns passam rápido, as raras ainda param a cena. */
const HOLD_MANY: Readonly<Record<RarityId, number>> = { comum: 110, raro: 190, epico: 650, lendario: 1300 }

/** Mais cartas do que um pacote sozinho traz. */
export const isMany = (cards: number) => cards > 8
/** Atraso entre uma carta e outra ao sair. */
export const dealStep = (cards: number) => (isMany(cards) ? 32 : 90)

/** Da mais comum para a mais rara, sem mexer na ordem entre iguais. */
export function byTension<T>(items: readonly T[], rarityOf: (item: T) => RarityId): T[] {
  const order = (item: T) => RARITY_IDS.length - RARITY_IDS.indexOf(rarityOf(item))
  return items.map((item, index) => ({ item, index })).sort((a, b) => order(a.item) - order(b.item) || a.index - b.index).map(({ item }) => item)
}

export function beatsOf(kind: OpeningKind, rarities: readonly RarityId[], packs = 1): Beat[] {
  const hold = isMany(rarities.length) ? HOLD_MANY : HOLD
  const beats: Beat[] = []
  let at = 0
  const push = (name: 'cair' | 'carregar' | 'segurar' | 'romper' | 'sair', length: number) => {
    beats.push({ at, kind: name })
    at += length
  }
  push('cair', LENGTH.cair[kind] + LENGTH.cairCadaPacote * (packs - 1))
  push('carregar', LENGTH.carregar[kind])
  push('segurar', LENGTH.segurar)
  push('romper', LENGTH.romper)
  push('sair', LENGTH.sair + dealStep(rarities.length) * rarities.length)
  rarities.forEach((rarity, index) => {
    beats.push({ at, kind: 'virar', index })
    at += hold[rarity]
  })
  beats.push({ at: at + LENGTH.fim, kind: 'fim' })
  return beats
}
