import { pilotIncome, partIncome, RULES } from '@/data/economy'
import { PILOT_BY_ID, PILOTS, type Pilot } from '@/data/pilots'
import { parsePartRef, SET_IDS, SETS, type SetId } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import type { Item, ItemKind } from '@/net/types'

export type Known =
  | { readonly kind: 'piloto'; readonly pilot: Pilot }
  | { readonly kind: 'peca'; readonly set: SetId; readonly slot: SlotId }
  | { readonly kind: 'coringa' }

/** O que o item é. Null se ele não existe nesta versão do jogo. */
export function knownOf({ kind, ref }: Pick<Item, 'kind' | 'ref'>): Known | null {
  if (kind === 'piloto') {
    const pilot = PILOT_BY_ID.get(Number(ref))
    return pilot ? { kind, pilot } : null
  }
  if (kind === 'coringa') return { kind }
  const part = parsePartRef(ref)
  return part ? { kind, set: part.setId, slot: part.slot } : null
}

export function nameOf(item: Pick<Item, 'kind' | 'ref'>): GameText {
  const known = knownOf(item)
  if (!known) return { pt: 'Item desconhecido', en: 'Unknown item' }
  if (known.kind === 'piloto') return { pt: known.pilot.name, en: known.pilot.name }
  if (known.kind === 'coringa') return { pt: 'Coringa', en: 'Joker' }
  const [set, slot] = [SETS[known.set].label, SLOT_LABELS[known.slot]]
  return { pt: `${slot.pt} ${set.pt}`, en: `${set.en} ${slot.en.toLowerCase()}` }
}

export function incomeOf(item: Pick<Item, 'kind' | 'ref' | 'level' | 'special'>): number {
  const known = knownOf(item)
  if (!known || known.kind === 'coringa') return 0
  const coins = known.kind === 'piloto' ? pilotIncome(known.pilot.rarity, item.level) : partIncome(item.level)
  return item.special ? coins * RULES.specialIncome : coins
}

/** Itens iguais no mesmo nível, com as especiais à parte, mostrados em um cartão só. */
export interface Stack {
  readonly key: string
  readonly items: readonly Item[]
  readonly top: Item
}

/** Peças na ordem dos sets e das partes; pilotos por raridade e, dentro dela, por popularidade. */
function orderOf(item: Item): number {
  const known = knownOf(item)
  if (!known) return Number.MAX_SAFE_INTEGER
  if (known.kind === 'coringa') return -1
  if (known.kind === 'piloto') return known.pilot.rank * PILOTS.length + PILOTS.indexOf(known.pilot)
  return SET_IDS.indexOf(known.set) * SLOT_IDS.length + SLOT_IDS.indexOf(known.slot)
}

export function stacksOf(items: readonly Item[], kind?: ItemKind): Stack[] {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if ((kind && item.kind !== kind) || !knownOf(item)) continue
    const key = `${item.kind}:${item.ref}:${item.level}:${item.special ? 'especial' : ''}`
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return [...groups]
    .flatMap(([key, group]) => (group[0] ? [{ key, items: group, top: group[0] }] : []))
    .sort((a, b) => b.top.level - a.top.level || orderOf(a.top) - orderOf(b.top) || Number(b.top.special ?? false) - Number(a.top.special ?? false))
}

export const isFree = (item: Item) => item.busy === null

/** Duas cópias do mesmo nível, prontas para fundir. A especial entra primeiro, para o resultado também ser. */
export function pairsOf(items: readonly Item[]): Item[][] {
  const pairs = new Map<string, Item[]>()
  for (const { items: same, top } of stacksOf(items.filter(({ kind }) => kind !== 'coringa'))) {
    const key = `${top.kind}:${top.ref}:${top.level}`
    pairs.set(key, [...(pairs.get(key) ?? []), ...same].sort((a, b) => Number(b.special ?? false) - Number(a.special ?? false)))
  }
  return [...pairs.values()].filter(({ length }) => length > 1)
}
