import { describe, expect, it } from 'vitest'
import { POST_BY_ID, POSTS } from '@/data/posts'
import type { Item } from '@/net/types'
import { forecast, goalAt, pointsOf, prizeSplit, readyIn, restLeft } from '@/state/posts'

let next = 0
const pilot = (ref: string, level = 1, more: Partial<Item> = {}): Item => ({ id: `p${++next}`, kind: 'piloto', ref, level, bound: false, locked: false, busy: null, special: false, edition: null, ...more })
const post = (id: string) => {
  const found = POST_BY_ID.get(id)
  if (!found) throw new Error(id)
  return found
}
const GOJO = '127691'

describe('conta dos postos', () => {
  it('dobra por nível, dobra na brilhante e soma metade no poder certo, até o nível do posto', () => {
    const [antenna, event] = [post('antena'), post('virada')]
    expect([1, 2, 3, 4, 5].map((level) => pointsOf(pilot(GOJO, level), antenna, 2))).toEqual([2, 4, 8, 16, 32])
    expect(pointsOf(pilot(GOJO), antenna, 1)).toBe(3)
    expect(pointsOf(pilot(GOJO, 1, { special: true }), antenna, 1)).toBe(6)
    expect(pointsOf(pilot(GOJO, 5), antenna, 1, 2)).toBe(6)
    expect(pointsOf(pilot('17'), event, 4)).toBe(3)
    expect([1, 2, 3, 4, 5].map((level) => goalAt(antenna.goal, level))).toEqual([96, 192, 384, 768, 1536])
  })

  it('prevê o nível e a soma com a carta nova', () => {
    const board = post('virada')
    const crew = [pilot('17', 3), null, null, null]
    expect(forecast(board, crew, 2, pilot('40', 2), 3)).toEqual({ level: 2, rate: 12 })
    expect(forecast(board, crew, 1, null, 3)).toEqual({ level: 3, rate: 0 })
  })

  it('diz quando fica pronto, contando as viradas de ciclo', () => {
    const state = { points: 40, goal: 48, rate: 4 }
    expect(readyIn(state, 1000, 1600, 14_400)).toBe(600 + 14_400)
    expect(readyIn({ ...state, rate: 8 }, 1000, 1600, 14_400)).toBe(600)
    expect(readyIn({ ...state, rate: 0 }, 1000, 1600, 14_400)).toBeNull()
    expect(readyIn({ ...state, points: 48 }, 1000, 1600, 14_400)).toBe(0)
  })

  it('separa o prêmio certo do sorteado e mede o descanso', () => {
    expect(prizeSplit(150)).toEqual({ sure: 1, chance: 50 })
    expect(prizeSplit(200)).toEqual({ sure: 2, chance: 0 })
    expect(restLeft({ restUntil: 500 }, 440)).toBe(60)
    expect(restLeft({ restUntil: null }, 440)).toBe(0)
    for (const { prizes } of POSTS) expect([...prizes].sort((a, b) => a - b)).toEqual(prizes)
  })
})
