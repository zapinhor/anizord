import { describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { PART_PACKS, PILOT_PACKS } from '@/data/packs'
import { PILOT_BY_ID, PILOTS } from '@/data/pilots'
import type { RarityId } from '@/data/rarities'
import { PACKS } from '@/i18n/packs'
import type { Item } from '@/net/types'
import { Particles } from '@/render/vfx/particles'
import { copiesOf } from '@/state/fusion'
import { incomeOf, stacksOf } from '@/state/items'
import { openingOf } from '@/ui/opening'
import { beatsOf, byTension, HOLD, LENGTH } from '@/ui/opening-timeline'
import { partPackLook, universeLook } from '@/ui/pack-art'
import { stampOf, tensionOf } from '@/ui/reveal-card'

const item = (id: string, ref: string) => ({ id, ref }) as Item

describe('ordem da abertura', () => {
  it('vira da mais comum para a mais rara, sem trocar iguais de lugar', () => {
    const cards: [string, RarityId][] = [['a', 'lendario'], ['b', 'comum'], ['c', 'epico'], ['d', 'comum'], ['e', 'raro']]
    expect(byTension(cards, ([, rarity]) => rarity).map(([id]) => id)).toEqual(['b', 'd', 'e', 'c', 'a'])
  })

  it('segue cair, carregar, segurar, romper, sair, virar e fim, sem voltar no tempo', () => {
    const beats = beatsOf('universo', ['comum', 'lendario'])
    expect(beats.map(({ kind }) => kind)).toEqual(['cair', 'carregar', 'segurar', 'romper', 'sair', 'virar', 'virar', 'fim'])
    expect(beats.every(({ at }, index) => index === 0 || at > (beats[index - 1]?.at ?? 0))).toBe(true)
    expect(beats[3]?.at).toBe(LENGTH.cair.universo + LENGTH.carregar.universo + LENGTH.segurar)
  })

  it('na troca, mostra os dois lados por mais tempo antes de girar', () => {
    const [enter, spin] = beatsOf('troca', ['comum'])
    expect([enter?.kind, spin?.kind, spin?.at]).toEqual(['cair', 'carregar', LENGTH.cair.troca])
    expect(LENGTH.cair.troca).toBeGreaterThan(LENGTH.cair.caixa * 3)
  })

  it('segura a tela por mais tempo na carta mais rara', () => {
    const last = (rarity: RarityId) => beatsOf('caixa', [rarity]).at(-1)?.at ?? 0
    expect(last('lendario') - last('comum')).toBe(HOLD.lendario - HOLD.comum)
    expect(last('lendario')).toBeLessThan(5000)
  })
})

describe('cinco de uma vez', () => {
  const many = Array.from({ length: 35 }, (): RarityId => 'comum')

  it('35 cartas comuns passam em menos de 10 segundos, e a lendária ainda para a cena', () => {
    const last = (rarities: readonly RarityId[]) => beatsOf('universo', rarities, 5).at(-1)?.at ?? 0
    expect(last(many)).toBeLessThan(10_000)
    expect(last([...many, 'lendario']) - last(many)).toBeGreaterThan(1200)
  })

  it('espera o último pacote cair antes de carregar', () => {
    expect(beatsOf('universo', many, 5)[1]?.at).toBe(LENGTH.cair.universo + 4 * LENGTH.cairCadaPacote)
  })
})

describe('novo ou repetido', () => {
  it('conta como novo só o primeiro de cada, e nunca o que já existia', () => {
    const { fresh } = openingOf([item('1', '17'), item('2', '17'), item('3', '40')], [item('0', '40')])
    expect([...(fresh ?? [])]).toEqual(['1'])
  })
})

describe('embalagens', () => {
  it('de todo universo saltam três cartas, e no Multiverso são três animes', () => {
    for (const pack of PILOT_PACKS) expect(universeLook(pack).pilots).toHaveLength(3)
    const general = PILOT_PACKS.find(({ id }) => id === 'geral')
    expect(general && new Set(universeLook(general).pilots.map(({ animeId }) => animeId)).size).toBe(3)
  })

  it('toda caixa mostra uma peça', () => {
    for (const pack of PART_PACKS) expect(partPackLook(pack).part).toBeDefined()
  })
})

describe('partículas', () => {
  const run = (particles: Particles, seconds: number) => {
    for (let time = 0; time < seconds; time += 1 / 60) particles.step(1 / 60)
  }

  it('somem sozinhas depois do estouro', () => {
    const particles = new Particles()
    particles.burst(0, 0, ['#fff'], 40, 900)
    particles.gather(0, 0, ['#fff'], 10, 200)
    particles.ring(0, 0, '#fff', 200)
    particles.shine(0, 0, '#fff', 300, 0.5)
    expect(particles.idle).toBe(false)
    run(particles, 2)
    expect(particles.idle).toBe(true)
  })

  it('raios sem fim ficam até alguém apagar', () => {
    const particles = new Particles()
    particles.shine(0, 0, '#fff', 300)
    run(particles, 5)
    expect(particles.idle).toBe(false)
    particles.dim()
    run(particles, 1)
    expect(particles.idle).toBe(true)
  })
})

describe('brilhantes e coringas na coleção', () => {
  const card = (id: string, changes: Partial<Item> = {}): Item => ({ id, kind: 'piloto', ref: '17', level: 1, bound: false, locked: false, busy: null, special: false, ...changes })
  const joker = (id: string) => card(id, { kind: 'coringa', ref: 'coringa' })

  it('a brilhante rende mais, fica em pilha própria e ainda faz par com a comum', () => {
    const cards = [card('a'), card('b', { special: true }), card('c', { level: 2 }), joker('d'), joker('e')]
    expect(incomeOf(card('b', { special: true }))).toBe(incomeOf(card('a')) * RULES.specialIncome)
    expect(incomeOf(joker('d'))).toBe(0)
    expect(stacksOf(cards).map(({ items }) => items.map(({ id }) => id))).toEqual([['c'], ['d', 'e'], ['b'], ['a']])
    expect(copiesOf(cards).map(({ items }) => items.map(({ id }) => id))).toEqual([['b', 'a'], ['c']])
  })

  it('na cena, extra pesa como épica e a lendária brilhante continua lendária', () => {
    expect(tensionOf(joker('a'))).toBe('epico')
    expect(tensionOf(card('b', { ref: '17', special: true }))).toBe(PILOT_BY_ID.get(17)?.rarity === 'lendario' ? 'lendario' : 'epico')
    expect(stampOf(joker('a'))).toBe(PACKS.coringa)
    const common = PILOTS.find(({ rarity }) => rarity === 'comum')
    expect(stampOf(card('c', { ref: String(common?.id) }))).toBeNull()
    expect(stampOf(card('d', { ref: String(common?.id), special: true }))).toBe(PACKS.brilhante)
  })
})
