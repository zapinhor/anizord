import { ANIMES } from '@/data/animes'
import { RULES } from '@/data/economy'
import { PILOTS } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import type { Item } from '@/net/types'

export type MedalId = 'nenhuma' | 'bronze' | 'prata' | 'ouro' | 'diamante'

/** Medalha pela parte completa: 1/4, metade, 3/4 e tudo. */
export function medalOf(count: number, total: number): MedalId {
  const share = total > 0 ? count / total : 0
  return share >= 1 ? 'diamante' : share >= 0.75 ? 'ouro' : share >= 0.5 ? 'prata' : share >= 0.25 ? 'bronze' : 'nenhuma'
}

export interface Album {
  /** Melhor nível de cada carta, na ordem pedida. Zero é o que falta. */
  readonly levels: readonly number[]
  readonly owned: number
  readonly medal: MedalId
  /** Nível do bônus: o da carta mais fraca. Zero enquanto falta alguma. */
  readonly level: number
  /** Moedas por ciclo. */
  readonly bonus: number
}

/** Mesma conta de game.bonus_of, para mostrar na tela. Quem paga é o banco. */
function albumOf(items: readonly Item[], kind: Item['kind'], refs: readonly string[], coins: number): Album {
  const levels = refs.map((ref) => items.reduce((best, item) => (item.kind === kind && item.ref === ref ? Math.max(best, item.level) : best), 0))
  const owned = levels.filter((level) => level > 0).length
  const level = Math.min(...levels)
  return { levels, owned, medal: medalOf(owned, refs.length), level, bonus: level > 0 ? coins * 2 ** (level - 1) : 0 }
}

export const setAlbums = (items: readonly Item[]) =>
  SET_IDS.map((set) => ({ set, ...albumOf(items, 'peca', SLOT_IDS.map((slot) => `${set}:${slot}`), RULES.setBonus) }))

export const universeAlbums = (items: readonly Item[]) =>
  ANIMES.map(({ id, label }) => {
    const pilots = PILOTS.filter(({ animeId }) => animeId === id)
    return { id, label, pilots, ...albumOf(items, 'piloto', pilots.map((pilot) => String(pilot.id)), RULES.universeBonus) }
  })

export const totalBonus = (items: readonly Item[]) => [...setAlbums(items), ...universeAlbums(items)].reduce((sum, { bonus }) => sum + bonus, 0)
