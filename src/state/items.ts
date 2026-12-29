import { EDITION_IDS, EDITIONS, isEdition, type EditionId } from '@/data/editions'
import { pilotIncome, partIncome, RULES, weaponIncome } from '@/data/economy'
import { MAX_LEVEL } from '@/data/levels'
import { PILOT_BY_ID, PILOTS, type Pilot } from '@/data/pilots'
import { parsePartRef, SET_IDS, SETS, type SetId } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { RARITY_IDS, type RarityId } from '@/data/rarities'
import { isWeaponId, WEAPON_IDS, WEAPONS, type WeaponId, type WeaponInfo } from '@/data/weapons'
import type { Item, ItemKind } from '@/net/types'

export type Known =
  | { readonly kind: 'piloto'; readonly pilot: Pilot }
  | { readonly kind: 'peca'; readonly set: SetId; readonly slot: SlotId }
  | { readonly kind: 'arma'; readonly id: WeaponId; readonly info: WeaponInfo }
  /** Sem `edition`, vale como cópia na fusão. Com ela, faz aquela especial. */
  | { readonly kind: 'coringa'; readonly edition: EditionId | null }

/** O que o item é. Null se ele não existe nesta versão do jogo. */
export function knownOf({ kind, ref }: Pick<Item, 'kind' | 'ref'>): Known | null {
  if (kind === 'piloto') {
    const pilot = PILOT_BY_ID.get(Number(ref))
    return pilot ? { kind, pilot } : null
  }
  if (kind === 'coringa') return ref === 'coringa' ? { kind, edition: null } : isEdition(ref) ? { kind, edition: ref } : null
  if (kind === 'arma') return isWeaponId(ref) ? { kind, id: ref, info: WEAPONS[ref] } : null
  const part = parsePartRef(ref)
  return part ? { kind, set: part.setId, slot: part.slot } : null
}

/** Peça e coringa não têm raridade. */
export function rarityOf(known: Known | null): RarityId | null {
  return known?.kind === 'piloto' ? known.pilot.rarity : known?.kind === 'arma' ? known.info.rarity : null
}

export function nameOf(item: Pick<Item, 'kind' | 'ref'> & Partial<Pick<Item, 'edition'>>): GameText {
  const known = knownOf(item)
  if (item.edition) {
    const [plain, label] = [nameOf({ kind: item.kind, ref: item.ref }), EDITIONS[item.edition].label]
    return { pt: `${plain.pt} ${label.pt}`, en: `${label.en} ${plain.en}` }
  }
  if (!known) return { pt: 'Item desconhecido', en: 'Unknown item' }
  if (known.kind === 'piloto') return { pt: known.pilot.name, en: known.pilot.name }
  if (known.kind === 'arma') return known.info.label
  if (known.kind === 'coringa') {
    const label = known.edition && EDITIONS[known.edition].label
    return label ? { pt: `Coringa ${label.pt}`, en: `${label.en} joker` } : { pt: 'Coringa', en: 'Joker' }
  }
  const [set, slot] = [SETS[known.set].label, SLOT_LABELS[known.slot]]
  return { pt: `${slot.pt} ${set.pt}`, en: `${set.en} ${slot.en.toLowerCase()}` }
}

export function incomeOf(item: Pick<Item, 'kind' | 'ref' | 'level' | 'special' | 'edition'>): number {
  const known = knownOf(item)
  if (!known || known.kind === 'coringa') return 0
  if (item.edition) return EDITIONS[item.edition][known.kind === 'piloto' ? 'pilotIncome' : 'partIncome']
  const coins = known.kind === 'piloto' ? pilotIncome(known.pilot.rarity, item.level) : known.kind === 'arma' ? weaponIncome(known.info.rarity, item.level) : partIncome(item.level)
  return item.special ? coins * RULES.specialIncome : coins
}

export const incomeSum = (items: readonly Item[]) => items.reduce((sum, item) => sum + incomeOf(item), 0)

/** Itens iguais no mesmo nível, com as brilhantes, as especiais e as armas afinadas à parte, mostrados em um cartão só. */
export interface Stack {
  readonly key: string
  readonly items: readonly Item[]
  readonly top: Item
}

/** Armas por raridade; peças na ordem dos sets e das partes; pilotos por raridade e, dentro dela, por popularidade. */
function orderOf(item: Item): number {
  const known = knownOf(item)
  if (!known) return Number.MAX_SAFE_INTEGER
  if (known.kind === 'coringa') return known.edition ? -2 - EDITION_IDS.indexOf(known.edition) : -1
  if (known.kind === 'piloto') return known.pilot.rank * PILOTS.length + PILOTS.indexOf(known.pilot)
  if (known.kind === 'arma') return (RARITY_IDS.length - RARITY_IDS.indexOf(known.info.rarity)) * WEAPON_IDS.length + WEAPON_IDS.indexOf(known.id)
  return SET_IDS.indexOf(known.set) * SLOT_IDS.length + SLOT_IDS.indexOf(known.slot)
}

export function stacksOf(items: readonly Item[], kind?: ItemKind): Stack[] {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if ((kind && item.kind !== kind) || !knownOf(item)) continue
    const key = `${item.kind}:${item.ref}:${item.level}:${item.edition ?? (item.special ? 'brilhante' : '')}:${item.tune ?? 0}`
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  const rank = ({ level, edition }: Item) => (edition ? MAX_LEVEL + 1 + EDITION_IDS.indexOf(edition) : level)
  return [...groups]
    .flatMap(([key, group]) => (group[0] ? [{ key, items: group, top: group[0] }] : []))
    .sort((a, b) => rank(b.top) - rank(a.top) || orderOf(a.top) - orderOf(b.top) || (b.top.tune ?? 0) - (a.top.tune ?? 0) || Number(b.top.special ?? false) - Number(a.top.special ?? false))
}

export const isFree = (item: Item) => item.busy === null
