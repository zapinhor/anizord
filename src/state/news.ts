import { isEdition } from '@/data/editions'
import { isLevel } from '@/data/levels'
import type { GameText } from '@/data/text'
import { NEWS, RANKING } from '@/i18n/ranking'
import type { FeedEntry } from '@/net/types'
import { knownOf, nameOf } from './items'

export interface NewsLine {
  readonly text: GameText
  readonly values: Readonly<Record<string, string | number>>
  /** Item da notícia, quando o texto fala de um. */
  readonly item: GameText | null
}

/** Frase de uma notícia. Null se ela for de um tipo ou item que esta versão não conhece. */
export function newsLine({ kind, player, data }: FeedEntry): NewsLine | null {
  if (kind === 'troca') return typeof data.with === 'string' ? { text: NEWS.troca, values: { player, other: data.with }, item: null } : null
  const item = { kind: data.kind === 'peca' ? 'peca' : 'piloto', ref: String(data.ref) } as const
  if (!(kind in NEWS) || !knownOf(item) || (kind === 'especial' && !isEdition(data.edition))) return null
  const values = {
    player,
    level: isLevel(data.level) ? data.level : 1,
    price: typeof data.price === 'number' ? data.price : 0,
  }
  return { text: NEWS[kind], values, item: nameOf({ ...item, edition: isEdition(data.edition) ? data.edition : null }) }
}

export function timeAgo(seconds: number): { text: GameText; count: number } {
  const minutes = Math.floor(Math.max(0, seconds) / 60)
  if (minutes < 1) return { text: RANKING.now, count: 0 }
  if (minutes < 60) return { text: RANKING.minutes, count: minutes }
  if (minutes < 24 * 60) return { text: RANKING.hours, count: Math.floor(minutes / 60) }
  return { text: RANKING.days, count: Math.floor(minutes / (24 * 60)) }
}
