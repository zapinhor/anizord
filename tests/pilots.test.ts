import { describe, expect, it } from 'vitest'
import { ANIMES } from '@/data/animes'
import { CLASS_IDS, DEFAULT_CLASS, hasClass } from '@/data/classes'
import { PILOTS, buildPilots } from '@/data/pilots'
import { RARITY_IDS, rarityForRank } from '@/data/rarities'

describe('raridade', () => {
  it.each([
    [1, 'lendario'], [2, 'epico'], [3, 'raro'], [4, 'comum'], [5, 'comum'], [30, 'comum'],
  ] as const)('posição %i é %s', (rank, rarity) => {
    expect(rarityForRank(rank)).toBe(rarity)
  })

  it.each([0, -1, 1.5, Number.NaN])('recusa a posição %d', (rank) => {
    expect(() => rarityForRank(rank)).toThrow(RangeError)
  })

  it('dá a cada universo 1 lendário, 1 épico, 1 raro e 2 comuns, com os custos combinados', () => {
    for (const anime of ANIMES) {
      const count = RARITY_IDS.map((id) => PILOTS.filter((pilot) => pilot.animeId === anime.id && pilot.rarity === id).length)
      expect(count).toEqual([1, 1, 1, 2])
    }
    const costs = RARITY_IDS.map((id) => new Set(PILOTS.filter((p) => p.rarity === id).map((p) => p.cost)))
    expect(costs).toEqual([new Set([6]), new Set([4]), new Set([3]), new Set([2])])
  })

  it('acompanha a popularidade: mudou o favorito, mudou a raridade', () => {
    const last = PILOTS.at(-1)!
    const [first] = buildPilots(PILOTS.map((p) => (p.id === last.id ? { ...p, favourites: 999_999 } : p)))
    expect(first).toMatchObject({ id: last.id, rarity: 'lendario', cost: 6 })
  })
})

describe('pilots.json', () => {
  it('tem 70 pilotos únicos, 5 por anime', () => {
    expect(new Set(PILOTS.map((pilot) => pilot.id)).size).toBe(70)
    for (const anime of ANIMES) {
      expect(PILOTS.filter((pilot) => pilot.animeId === anime.id)).toHaveLength(5)
    }
  })

  it('tem todos os pilotos classificados e as 8 classes em uso', () => {
    expect(PILOTS.filter((pilot) => !hasClass(pilot.id))).toEqual([])
    expect(new Set(PILOTS.map((pilot) => pilot.classId))).toEqual(new Set(CLASS_IDS))
  })

  it('dá a classe padrão a quem não está na tabela', () => {
    const [pilot] = buildPilots([{ ...PILOTS[0]!, id: 999_999_999 }])
    expect(pilot?.classId).toBe(DEFAULT_CLASS)
  })
})
