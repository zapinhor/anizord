import { leagueOf } from '@/data/cup'
import { isEdition } from '@/data/editions'
import { isLevel } from '@/data/levels'
import type { PackRef } from '@/data/packs'
import type { GameText } from '@/data/text'
import { NEWS, RANKING } from '@/i18n/ranking'
import type { Card, FeedEntry } from '@/net/types'
import { knownOf, nameOf } from './items'
import { packLabel, packRefOf } from './stock'

export interface NewsLine {
  readonly text: GameText
  readonly values: Readonly<Record<string, string | number>>
  /** Item da notícia, quando o texto fala de um. */
  readonly item: GameText | null
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Carta escrita pelo banco. Null se esta versão do jogo não a conhece. */
export function cardOf(value: unknown): Card | null {
  if (!isRecord(value)) return null
  const kind = value.kind === 'peca' || value.kind === 'arma' || value.kind === 'coringa' ? value.kind : 'piloto'
  const card: Card = { kind, ref: String(value.ref), level: isLevel(value.level) ? value.level : 1, special: value.special === true, edition: isEdition(value.edition) ? value.edition : null }
  return knownOf(card) ? card : null
}

/** O que foi aberto e as melhores cartas que saíram, de uma notícia do tipo pacote. */
export function openedIn({ kind, data }: FeedEntry): { packs: PackRef[]; cards: Card[] } {
  if (kind !== 'pacote') return { packs: [], cards: [] }
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
  return { packs: list(data.packs).flatMap((pack) => packRefOf(pack) ?? []), cards: list(data.items).flatMap((item) => cardOf(item) ?? []) }
}

/** "2× Multiverso, Magia" */
function packNames(packs: readonly PackRef[]): GameText {
  const counts = new Map<string, { label: GameText; count: number }>()
  for (const pack of packs) {
    const label = packLabel(pack)
    counts.set(label.pt, { label, count: (counts.get(label.pt)?.count ?? 0) + 1 })
  }
  const join = (lang: keyof GameText) => [...counts.values()].map(({ label, count }) => (count > 1 ? `${count}× ${label[lang]}` : label[lang])).join(', ')
  return { pt: join('pt'), en: join('en') }
}

/** Frase de uma notícia. Null se ela for de um tipo ou item que esta versão não conhece. */
export function newsLine(entry: FeedEntry): NewsLine | null {
  const { kind, player, data } = entry
  if (kind === 'troca') return typeof data.with === 'string' ? { text: NEWS.troca, values: { player, other: data.with }, item: null } : null
  if (kind === 'pacote') {
    const { packs, cards } = openedIn(entry)
    return packs.length > 0 && cards.length > 0 ? { text: NEWS.pacote, values: { player }, item: packNames(packs) } : null
  }
  if (kind === 'prestigio') return typeof data.level === 'number' ? { text: NEWS.prestigio, values: { player, level: data.level }, item: null } : null
  if (kind === 'campeonato') {
    const league = leagueOf(Number(data.league))
    return league ? { text: NEWS.campeonato, values: { player }, item: league.name } : null
  }
  if (kind === 'comite') return typeof data.name === 'string' ? { text: NEWS.comite, values: { player }, item: { pt: data.name, en: data.name } } : null
  if (kind === 'roleta') {
    const card = cardOf(data)
    return card ? { text: NEWS.roleta, values: { player }, item: nameOf(card) } : null
  }
  const item = { kind: data.kind === 'peca' || data.kind === 'arma' ? data.kind : 'piloto', ref: String(data.ref) } as const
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
