import { describe, expect, it } from 'vitest'
import { GAME_TEXT } from './text'
import { RULES } from '@/data/economy'
import type { Item } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks } from '@/state/filters'
import { copiesOf, fits, foilChance, fusionCount, place, planOf, recipeOf, resultOf } from '@/state/fusion'
import { stacksOf } from '@/state/items'

let next = 0
const card = (ref: string, level = 1, more: Partial<Item> = {}): Item => ({ id: `i${++next}`, kind: ref.includes(':') ? 'peca' : 'piloto', ref, level, bound: false, locked: false, busy: null, special: false, edition: null, ...more })
const joker = (ref = 'coringa') => card('17', 1, { kind: 'coringa', ref })

describe('mesa de fusão', () => {
  it('reconhece par, mistura, coringa e especial', () => {
    expect(recipeOf([card('17'), card('17')])).toBe('par')
    expect(recipeOf([card('17'), card('40')])).toBeNull()
    expect(recipeOf([card('17'), card('40'), card('27')])).toBe('mistura')
    expect(recipeOf([card('17', 2), joker()])).toBeNull()
    expect(recipeOf([card('17', 2), joker(), joker()])).toBe('coringa')
    expect(recipeOf([card('17', 4), joker('blindada')])).toBe('especial')
  })

  it('cada coringa de especial só aceita o nível dele', () => {
    for (const [ref, level] of [['aurora', 3], ['blindada', 4], ['magma', 5], ['eclipse', 5]] as const) {
      for (const other of [1, 2, 3, 4, 5]) expect(fits([joker(ref)], card('17', other))).toBe(other === level)
    }
    expect(fits([joker('magma')], joker('eclipse'))).toBe(false)
    expect(fits([joker('aurora')], joker())).toBe(false)
    expect(fits([card('17', 3), card('17', 3)], joker('aurora'))).toBe(false)
  })

  it('apaga o que não combina: nível, tipo, repetida na mistura e nível máximo', () => {
    expect(fits([card('17')], card('17', 2))).toBe(false)
    expect(fits([card('17')], card('farol:cabeca'))).toBe(false)
    expect(fits([card('17'), card('40')], card('17'))).toBe(false)
    expect(fits([card('17'), card('17')], card('17'))).toBe(false)
    expect(fits([card('17', 5)], card('17', 5))).toBe(false)
    expect(fits([card('17', 5)], joker())).toBe(false)
  })

  it('mostra o resultado: nível acima, brilho mantido ou a especial', () => {
    expect(resultOf([card('17', 2, { special: true }), card('17', 2)])).toMatchObject({ level: 3, special: true, edition: null })
    expect(resultOf([card('17', 3, { special: true }), joker('aurora')])).toMatchObject({ level: 3, special: false, edition: 'aurora' })
    expect(resultOf([card('17'), card('40'), card('27')])).toBeNull()
  })

  it('a chance de sair brilhante depende de quantas brilhantes entram', () => {
    const foil = (ref: string, level = 1) => card(ref, level, { special: true })
    expect(foilChance([card('17'), card('17')])).toBe(0)
    expect(foilChance([foil('17'), card('17')])).toBe(RULES.shinyFusePercent)
    expect(foilChance([foil('17'), foil('17')])).toBe(100)
    expect(foilChance([foil('17'), card('40'), card('27')])).toBe(33)
    expect(foilChance([foil('17'), foil('40'), card('27')])).toBe(67)
    expect(foilChance([foil('17', 2), joker(), joker()])).toBe(100)
    expect(foilChance([foil('17', 3), joker('aurora')])).toBe(0)
    expect(foilChance([foil('17')])).toBe(0)
  })

  it('completa os coringas que a carta pede, sem passar do que existe', () => {
    const jokers = [joker(), joker(), joker()]
    const [first] = jokers
    if (!first) throw new Error('sem coringa')
    expect(place([card('17', 3)], first, jokers)).toHaveLength(4)
    expect(place([first], card('17', 2), jokers)).toHaveLength(3)
    expect(place([card('17', 4)], first, jokers)).toHaveLength(4)
    expect(place([card('17', 5)], first, jokers)).toHaveLength(1)
  })
})

describe('quantas fusões dá para fazer', () => {
  it('conta a cascata e ignora travadas, em uso, especiais e coringas', () => {
    expect(fusionCount(Array.from({ length: 9 }, () => card('17')))).toBe(4 + 2 + 1)
    expect(fusionCount([card('17'), card('17', 1, { special: true })])).toBe(1)
    expect(fusionCount([card('17', 1, { special: true }), card('17', 1, { special: true })])).toBe(1)
    expect(fusionCount([card('17'), card('17', 1, { locked: true }), card('40'), card('40', 1, { busy: 'robo' })])).toBe(0)
    expect(fusionCount([card('17', 5), card('17', 5), joker(), joker(), card('27', 3, { edition: 'aurora' }), card('27', 3, { edition: 'aurora' })])).toBe(0)
  })

  it('sem misturar, a sobra brilhante fica; misturando, vira um par de sorteio', () => {
    const three = [card('17', 2, { special: true }), card('17', 2), card('17', 2)]
    expect(planOf(three, false)[0]).toMatchObject({ fusions: 1, risky: 0 })
    const pair = [card('17', 2, { special: true }), card('17', 2)]
    expect(planOf(pair, false)).toEqual([])
    expect(planOf(pair)[0]).toMatchObject({ fusions: 1, risky: 1, made: [{ level: 3, special: true }] })
    // Duas de cada: cada lado forma o seu par, e só o de cima é sorteio.
    const four = [card('17', 1, { special: true }), card('17', 1, { special: true }), card('17'), card('17')]
    expect(planOf(four)[0]).toMatchObject({ fusions: 3, risky: 1 })
    expect(planOf(four, false)[0]).toMatchObject({ fusions: 2, risky: 0 })
  })

  it('mostra só as cartas que somem e o que nasce delas', () => {
    const foils = [card('17', 1, { special: true }), card('17', 1, { special: true })]
    const [plan, ...rest] = planOf([card('17'), card('17'), card('17'), card('17'), ...foils, card('17', 2), card('40')], false)
    expect(rest).toEqual([])
    // As 4 comuns viram 2 de nível 2, que com a que já existia dão uma de nível 3 e sobra uma. As brilhantes só se juntam entre si.
    expect(plan?.used).toHaveLength(7)
    expect(plan?.used).toEqual(expect.arrayContaining(foils))
    expect(plan?.made.map(({ level, special }) => `${level}${special ? ' brilhante' : ''}`).sort()).toEqual(['2', '2 brilhante', '3'])
    expect(plan?.fusions).toBe(4)
  })
})

describe('filtros da coleção', () => {
  const items = [card('17', 3), card('17', 3, { locked: true }), card('40', 1, { special: true }), card('farol:cabeca', 2, { busy: 'robo' }), card('farol:cabeca', 5, { edition: 'eclipse' }), joker('magma')]
  const show = (change: Partial<typeof NO_FILTERS>, wishes: { kind: 'piloto' | 'peca'; ref: string }[] = []) =>
    filterItems(items, { ...NO_FILTERS, ...change }, wishes, GAME_TEXT).map((item) => items.indexOf(item))

  it('filtra por texto sem acento, tipo, nível, S, acabamento e situação', () => {
    expect(show({})).toEqual([0, 1, 2, 3, 4, 5])
    expect(show({ text: 'NARUTO' })).toEqual([0, 1])
    expect(show({ text: 'cabeça farol' })).toEqual(show({ text: 'cabeca' }))
    expect(show({ kind: 'peca' })).toEqual([3, 4, 5])
    expect(show({ level: '3' })).toEqual([0, 1])
    expect(show({ level: 'S' })).toEqual([4])
    expect(show({ finish: 'brilhante' })).toEqual([2])
    expect(show({ finish: 'eclipse' })).toEqual([4])
    expect(show({ group: 'set:farol' })).toEqual([3, 4])
    expect(show({ type: 'parte:cabeca', level: '2' })).toEqual([3])
    expect(show({ locked: 'sim' })).toEqual([1])
    expect(show({ used: 'sim' })).toEqual([3])
    expect(show({ repeated: 'sim' })).toEqual([0, 1])
    expect(show({ wished: 'sim' }, [{ kind: 'piloto', ref: '40' }])).toEqual([2])
  })

  it('ordena por renda, repetidas e nome, nos dois sentidos', () => {
    const names = (sort: 'nome' | 'repetidas' | 'nivel', down: boolean) => sortStacks(stacksOf(items), { sort, down }, items, GAME_TEXT).map(({ top }) => items.indexOf(top))
    expect(names('repetidas', true)[0]).toBe(0)
    expect(names('nome', false)).toEqual([...names('nome', true)].reverse())
    expect(names('nivel', false)[0]).toBe(2)
  })

  it('junta a brilhante com a comum do mesmo nível', () => {
    const pair = [card('17', 2), card('17', 2, { special: true })]
    expect(copiesOf(pair)[0]?.items.map(({ special }) => special)).toEqual([true, false])
  })
})
