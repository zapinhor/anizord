import { isEdition, type EditionId } from '@/data/editions'
import type { ClassId } from '@/data/classes'
import { RARITY_IDS, type RarityId } from '@/data/rarities'
import type { SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { MAX_LEVEL } from '@/data/levels'
import type { MountId } from '@/data/weapons'
import type { CardKind, CardRef, Item } from '@/net/types'
import { incomeOf, knownOf, nameOf, rarityOf, type Known, type Stack } from './items'

export const SORT_IDS = ['nivel', 'renda', 'raridade', 'repetidas', 'novas', 'nome'] as const
export type SortId = (typeof SORT_IDS)[number]
export type Answer = 'tanto' | 'sim' | 'nao'
export type LevelFilter = 'todos' | '1' | '2' | '3' | '4' | '5' | 'S'

export interface CardFilters {
  readonly text: string
  readonly sort: SortId
  /** Do maior para o menor. No nome, de Z a A. */
  readonly down: boolean
  readonly kind: CardKind | 'todos'
  /** Universo do piloto, set da peça ou set que combina com a arma: "anime:20", "set:farol". */
  readonly group: string
  /** Poder do piloto, parte do robô ou encaixe da arma: "poder:ataque", "parte:cabeca", "encaixe:mao". */
  readonly type: string
  readonly rarity: RarityId | 'todas'
  readonly finish: 'todos' | 'comum' | 'brilhante' | EditionId
  readonly level: LevelFilter
  readonly wished: Answer
  readonly locked: Answer
  readonly used: Answer
  readonly repeated: Answer
}

export const NO_FILTERS: CardFilters = {
  text: '', sort: 'nivel', down: true, kind: 'todos', group: 'todos', type: 'todos', rarity: 'todas', finish: 'todos', level: 'todos',
  wished: 'tanto', locked: 'tanto', used: 'tanto', repeated: 'tanto',
}

export const groupOfAnime = (id: number) => `anime:${id}`
export const groupOfSet = (id: SetId) => `set:${id}`
export const typeOfPower = (id: ClassId) => `poder:${id}`
export const typeOfSlot = (id: SlotId) => `parte:${id}`
export const typeOfMount = (id: MountId) => `encaixe:${id}`

function groupOf(known: Known): string {
  if (known.kind === 'piloto') return groupOfAnime(known.pilot.animeId)
  if (known.kind === 'coringa') return ''
  return groupOfSet(known.kind === 'arma' ? known.info.paint : known.set)
}

function typeOf(known: Known): string {
  if (known.kind === 'piloto') return typeOfPower(known.pilot.classId)
  if (known.kind === 'coringa') return ''
  return known.kind === 'arma' ? typeOfMount(known.info.mount) : typeOfSlot(known.slot)
}

const PANEL = ['group', 'type', 'rarity', 'finish', 'level', 'wished', 'locked', 'used', 'repeated'] as const

/** Quantos filtros do painel estão ligados. */
export const activeFilters = (filters: CardFilters) => PANEL.filter((key) => filters[key] !== NO_FILTERS[key]).length

/** Sem acento e sem maiúscula, para "saitama" achar "Saitama" e "tronco" achar "Tronco". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const agrees = (answer: Answer, value: boolean) => answer === 'tanto' || (answer === 'sim') === value

const cardOf = ({ kind, ref }: CardRef | Item) => `${kind}:${ref}`

/** Itens que passam pelos filtros. Coringa só some quando o filtro pede algo que ele não tem. */
export function filterItems(items: readonly Item[], filters: CardFilters, wishes: readonly CardRef[], t: (text: GameText) => string): Item[] {
  const wished = new Set(wishes.map(cardOf))
  const copies = new Map<string, number>()
  const copyKey = (item: Item) => `${cardOf(item)}:${item.level}:${item.edition ?? ''}`
  for (const item of items) copies.set(copyKey(item), (copies.get(copyKey(item)) ?? 0) + 1)
  const words = plain(filters.text).split(/\s+/).filter(Boolean)

  return items.filter((item) => {
    const known = knownOf(item)
    if (!known || (filters.kind !== 'todos' && item.kind !== filters.kind && item.kind !== 'coringa')) return false
    if (filters.level !== 'todos' && (item.kind === 'coringa' || (item.edition ? 'S' : String(item.level)) !== filters.level)) return false
    const finish = item.edition ?? (item.special ? 'brilhante' : 'comum')
    if (filters.finish !== 'todos' && (item.kind === 'coringa' || finish !== filters.finish)) return false
    if (filters.rarity !== 'todas' && rarityOf(known) !== filters.rarity) return false
    if (filters.group !== 'todos' && groupOf(known) !== filters.group) return false
    if (filters.type !== 'todos' && typeOf(known) !== filters.type) return false
    if (!agrees(filters.wished, wished.has(cardOf(item))) || !agrees(filters.locked, item.locked)) return false
    if (!agrees(filters.used, item.busy !== null) || !agrees(filters.repeated, (copies.get(copyKey(item)) ?? 0) > 1)) return false
    if (words.length === 0) return true
    const text = plain(`${t(nameOf(item))} ${known.kind === 'piloto' ? `${known.pilot.animeLabel} ${known.pilot.animeName}` : ''}`)
    return words.every((word) => text.includes(word))
  })
}

const LEVEL_OF_EDITION = MAX_LEVEL + 1
const levelOf = (item: Item) => (item.kind === 'coringa' ? (isEdition(item.ref) ? LEVEL_OF_EDITION + 1 : LEVEL_OF_EDITION) : item.edition ? LEVEL_OF_EDITION : item.level)

/** Peso da raridade. Peça não tem: fica abaixo da comum. */
function rarityRank(item: Item): number {
  const rarity = rarityOf(knownOf(item))
  return rarity ? RARITY_IDS.length - RARITY_IDS.indexOf(rarity) : 0
}

/** Põe os grupos na ordem pedida. Empate fica na ordem de sempre. "items" vem do mais novo ao mais velho. */
export function sortStacks(stacks: readonly Stack[], { sort, down }: Pick<CardFilters, 'sort' | 'down'>, items: readonly Item[], t: (text: GameText) => string): Stack[] {
  const age = new Map(items.map(({ id }, index) => [id, items.length - index]))
  const value: Readonly<Record<Exclude<SortId, 'nome'>, (stack: Stack) => number>> = {
    nivel: ({ top }) => levelOf(top),
    renda: ({ top }) => incomeOf(top),
    raridade: ({ top }) => rarityRank(top),
    repetidas: ({ items: same }) => same.length,
    novas: ({ items: same }) => Math.max(...same.map(({ id }) => age.get(id) ?? 0)),
  }
  const turn = down ? -1 : 1
  if (sort === 'nome') return [...stacks].sort((a, b) => turn * t(nameOf(a.top)).localeCompare(t(nameOf(b.top))))
  return [...stacks].sort((a, b) => turn * (value[sort](a) - value[sort](b)))
}
