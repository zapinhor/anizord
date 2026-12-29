import { RULES } from '@/data/economy'
import { EDITIONS, type EditionId } from '@/data/editions'
import { MAX_LEVEL } from '@/data/levels'
import type { Item } from '@/net/types'
import { isFree, knownOf, type Stack } from './items'

/** O que pode ir para a mesa: livre e destravado. Especial não funde de novo. */
export const canFuse = (item: Item) => isFree(item) && !item.locked && !item.edition

const pairKey = ({ kind, ref, level }: Item) => `${kind}:${ref}:${level}`

/** Cópias que fazem par, juntas. A brilhante vem primeiro. */
export function copiesOf(items: readonly Item[]): Stack[] {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if (item.kind === 'coringa' || !knownOf(item)) continue
    const key = pairKey(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return [...groups].flatMap(([key, group]) => {
    const same = [...group].sort((a, b) => Number(b.special ?? false) - Number(a.special ?? false))
    return same[0] ? [{ key, items: same, top: same[0] }] : []
  })
}

export interface FusionPlan {
  readonly key: string
  /** Cartas da coleção que somem. */
  readonly used: readonly Item[]
  /** O que sobra no lugar delas, já no nível final. Com sorteio de brilho, é o resultado mais provável. */
  readonly made: readonly Item[]
  readonly fusions: number
  /** Quantas dessas fusões juntam uma brilhante com uma comum e podem perder o brilho. */
  readonly risky: number
}

/**
 * O que o "Fundir todas" faz com cada carta, contando os pares que nascem das próprias fusões. Mesma conta de fuse_all:
 * primeiro brilhante com brilhante e comum com comum. Com `mix`, a sobra de cada lado forma um último par, que é sorteio.
 */
export function planOf(items: readonly Item[], mix = true): FusionPlan[] {
  const cards = new Map<string, Item[]>()
  for (const item of items) {
    if (item.kind === 'coringa' || !canFuse(item) || !knownOf(item)) continue
    const key = `${item.kind}:${item.ref}`
    const same = cards.get(key)
    if (same) same.push(item)
    else cards.set(key, [item])
  }
  return [...cards].flatMap(([key, same]) => {
    const own = new Set(same)
    const used: Item[] = []
    const made: Item[] = []
    let [fusions, risky] = [0, 0]
    let risen: Item[] = []
    for (let level = 1; level < MAX_LEVEL; level += 1) {
      const pool = [...same.filter((item) => item.level === level), ...risen]
      const born: Item[] = []
      const alone: Item[] = []
      const join = (first: Item, second: Item) => {
        used.push(...[first, second].filter((item) => own.has(item)))
        born.push({ ...first, id: `${key}:${level + 1}:${born.length}`, level: level + 1, bound: first.bound || second.bound, tune: Math.max(first.tune ?? 0, second.tune ?? 0) })
        fusions += 1
      }
      for (const foil of [true, false]) {
        const line = pool.filter(({ special }) => Boolean(special) === foil)
        const pairs = Math.floor(line.length / 2)
        line.slice(0, pairs).forEach((item, index) => join(item, line[index + pairs] ?? item))
        alone.push(...line.slice(pairs * 2))
      }
      const [foil, plain] = alone
      if (mix && foil && plain) {
        join(foil, plain)
        risky += 1
      } else made.push(...alone.filter((item) => !own.has(item)))
      risen = born
    }
    made.push(...risen)
    return fusions > 0 ? [{ key, used, made, fusions, risky }] : []
  })
}

/** Quantas fusões de pares dá para fazer agora. */
export const fusionCount = (items: readonly Item[]) => planOf(items).reduce((total, { fusions }) => total + fusions, 0)

export type Recipe = 'par' | 'mistura' | 'coringa' | 'especial'

interface Table {
  readonly cards: readonly Item[]
  /** Coringas comuns, que valem como cópia. */
  readonly wild: number
  /** Especiais pedidas pelos coringas da mesa. */
  readonly molds: readonly EditionId[]
}

function tableOf(chosen: readonly Item[]): Table {
  const molds = chosen.flatMap((item) => {
    const known = knownOf(item)
    return known?.kind === 'coringa' && known.edition ? [known.edition] : []
  })
  const cards = chosen.filter(({ kind }) => kind !== 'coringa')
  return { cards, wild: chosen.length - cards.length - molds.length, molds }
}

/** A mesa ainda pode virar uma fusão, do jeito que está ou com mais itens? */
function isOpen({ cards, wild, molds }: Table): boolean {
  const [first] = cards
  const refs = new Set(cards.map(({ ref }) => ref)).size
  if (cards.some(({ kind, level }) => kind !== first?.kind || level !== first.level)) return false
  if (molds.length > 0) {
    const level = molds[0] && EDITIONS[molds[0]].level
    return molds.length === 1 && wild === 0 && cards.length <= 1 && (!first || first.level === level)
  }
  if (wild > 0) return cards.length <= 1 && wild <= (first?.level ?? MAX_LEVEL - 1) && (first?.level ?? 1) < MAX_LEVEL
  if (cards.length <= 1) return true
  return first !== undefined && first.level < MAX_LEVEL && ((refs === 1 && cards.length === 2) || (refs === cards.length && cards.length <= 3))
}

export const fits = (chosen: readonly Item[], item: Item) => isOpen(tableOf([...chosen, item]))

/** Que fusão a mesa já faz. Null enquanto falta alguma coisa. */
export function recipeOf(chosen: readonly Item[]): Recipe | null {
  const table = tableOf(chosen)
  const { cards, wild, molds } = table
  const [first, second] = cards
  if (!first || !isOpen(table)) return null
  if (molds.length > 0) return 'especial'
  if (wild > 0) return wild === first.level ? 'coringa' : null
  if (!second) return null
  if (first.ref === second.ref) return 'par'
  return cards.length === 3 ? 'mistura' : null
}

/** Chance, em %, de o resultado sair brilhante. Mesma conta de fuse: o coringa não muda o brilho da carta. */
export function foilChance(chosen: readonly Item[]): number {
  const recipe = recipeOf(chosen)
  if (!recipe || recipe === 'especial') return 0
  const { cards } = tableOf(chosen)
  const foils = cards.filter(({ special }) => special).length
  if (foils === 0 || foils === cards.length) return foils === 0 ? 0 : 100
  return recipe === 'par' ? RULES.shinyFusePercent : Math.round((foils * 100) / cards.length)
}

/** A carta que vai sair, com o brilho mais provável. Null na mistura, que é sorteio, e enquanto a mesa não está pronta. */
export function resultOf(chosen: readonly Item[]): Pick<Item, 'kind' | 'ref' | 'level' | 'special' | 'edition'> | null {
  const recipe = recipeOf(chosen)
  const { cards, molds } = tableOf(chosen)
  const [first] = cards
  if (!first || !recipe || recipe === 'mistura') return null
  const { kind, ref, level } = first
  if (recipe === 'especial') return { kind, ref, level, special: false, edition: molds[0] ?? null }
  return { kind, ref, level: level + 1, special: foilChance(chosen) >= 50, edition: null }
}

/** Põe um item na mesa. Com carta e coringa comum juntos, completa os coringas que faltam, se houver. */
export function place(chosen: readonly Item[], item: Item, jokers: readonly Item[]): readonly Item[] {
  if (!fits(chosen, item)) return chosen
  const next = [...chosen, item]
  const { cards, wild } = tableOf(next)
  const [card] = cards
  if (!card || wild === 0) return next
  const rest = jokers.filter(({ id }) => next.every((used) => used.id !== id))
  return [...next, ...rest.slice(0, card.level - wild)]
}
