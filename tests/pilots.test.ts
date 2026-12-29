import { describe, expect, it } from 'vitest'
import { BEST_SLOT_BY_PILOT_ID } from '@/data/affinity'
import { ANIMES } from '@/data/animes'
import { CLASS_IDS, DEFAULT_CLASS, hasClass } from '@/data/classes'
import { PILOTS, buildPilots } from '@/data/pilots'
import { RARITY_IDS, rarityForRank } from '@/data/rarities'

describe('raridade', () => {
  it.each([
    [1, 'lendario'], [2, 'epico'], [3, 'epico'], [4, 'raro'], [6, 'raro'], [7, 'comum'], [30, 'comum'],
  ] as const)('posição %i é %s', (rank, rarity) => {
    expect(rarityForRank(rank)).toBe(rarity)
  })

  it.each([0, -1, 1.5, Number.NaN])('recusa a posição %d', (rank) => {
    expect(() => rarityForRank(rank)).toThrow(RangeError)
  })

  it('dá a cada universo 1 lendário, 2 épicos, 3 raros e o resto comum, com os custos combinados', () => {
    for (const anime of ANIMES) {
      const count = RARITY_IDS.map((id) => PILOTS.filter((pilot) => pilot.animeId === anime.id && pilot.rarity === id).length)
      expect(count).toEqual([1, 2, 3, anime.characters.length - 6])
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
  it('tem os pilotos da lista, sem repetir, e 9 ou mais por anime', () => {
    expect(new Set(PILOTS.map((pilot) => pilot.id)).size).toBe(PILOTS.length)
    for (const anime of ANIMES) {
      const ids = PILOTS.filter((pilot) => pilot.animeId === anime.id).map(({ id }) => id)
      expect(ids.sort()).toEqual([...anime.characters].sort())
      expect(ids.length).toBeGreaterThanOrEqual(9)
    }
  })

  it('tem todos os pilotos classificados e as 8 classes em uso', () => {
    expect(PILOTS.filter((pilot) => !hasClass(pilot.id))).toEqual([])
    expect(new Set(PILOTS.map((pilot) => pilot.classId))).toEqual(new Set(CLASS_IDS))
  })

  it('tem todas as raridades em cada poder, para nenhum pacote ficar sem lendário', () => {
    for (const id of CLASS_IDS) {
      expect(new Set(PILOTS.filter((pilot) => pilot.classId === id).map((pilot) => pilot.rarity)).size).toBe(RARITY_IDS.length)
    }
  })

  it('tem o melhor encaixe de todos escolhido à mão', () => {
    expect(PILOTS.filter(({ id }) => !BEST_SLOT_BY_PILOT_ID.has(id)).map(({ name }) => name)).toEqual([])
  })

  it('dá a classe padrão a quem não está na tabela', () => {
    const [pilot] = buildPilots([{ ...PILOTS[0]!, id: 999_999_999 }])
    expect(pilot?.classId).toBe(DEFAULT_CLASS)
  })
})
