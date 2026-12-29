import { afterEach, describe, expect, it, vi } from 'vitest'
import { BATTLE, SHRINK } from '@/data/balance'
import { SLOT_IDS } from '@/data/slots'
import type { BattleEvent, Side } from '@/game/battle/events'
import { simulateBattle } from '@/game/battle/simulate'
import { eventsOf, summarizeBattle } from '@/game/battle/summary'
import { randomBuild } from '@/game/random-build'
import { createRng } from '@/game/rng'
import { build } from './helpers/builds'

const A = build('rukia', 'nanami', 'sasuke', 'law', 'midoriya')
const B = build('luffy', 'gohan', 'shikamaru', 'piccolo', 'sanji')

const rng = createRng(2026)
const FIGHTS = Array.from({ length: 600 }, (_, seed) => simulateBattle(randomBuild(rng), randomBuild(rng), seed))
const SECONDS = FIGHTS.map((events) => summarizeBattle(events).seconds)

afterEach(() => vi.restoreAllMocks())

/** Junta os eventos de várias seeds, para achar efeitos que dependem de sorte. */
function manyEvents(a: typeof A, b: typeof B, seeds = 40): BattleEvent[] {
  return Array.from({ length: seeds }, (_, seed) => simulateBattle(a, b, seed)).flat()
}

describe('determinismo', () => {
  it('mesmos robôs e mesma seed dão exatamente os mesmos eventos', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(simulateBattle(A, B, seed)).toEqual(simulateBattle(A, B, seed))
    }
  })

  it('seeds diferentes dão lutas diferentes', () => {
    const fights = new Set(Array.from({ length: 20 }, (_, seed) => JSON.stringify(simulateBattle(A, B, seed).slice(1))))
    expect(fights.size).toBe(20)
  })

  it('não usa Math.random nem relógio, e não altera os robôs', () => {
    const random = vi.spyOn(Math, 'random')
    const now = vi.spyOn(Date, 'now')
    const copy = structuredClone(A)
    simulateBattle(A, B, 3)
    expect(random).not.toHaveBeenCalled()
    expect(now).not.toHaveBeenCalled()
    expect(A).toEqual(copy)
  })

  it('o nome do robô não muda o resultado', () => {
    const renamed = simulateBattle({ ...A, name: 'Outro nome' }, B, 9)
    expect(renamed.slice(1)).toEqual(simulateBattle(A, B, 9).slice(1))
  })
})

describe('duração', () => {
  it('nenhuma luta passa de 30 segundos', () => {
    expect(Math.max(...SECONDS)).toBeLessThanOrEqual(BATTLE.maxSeconds)
  })

  it('a maioria das lutas dura de 15 a 25 segundos', () => {
    const inRange = SECONDS.filter((seconds) => seconds >= 15 && seconds <= 25).length
    expect(inRange / SECONDS.length).toBeGreaterThan(0.8)
  })

  it('a arena encolhe aos 20 segundos, com dano crescente', () => {
    const long = FIGHTS.filter((events) => summarizeBattle(events).seconds > SHRINK.startSeconds + 2)
    expect(long.length).toBeGreaterThan(0)
    for (const events of long) {
      expect(eventsOf(events, 'shrink').map((event) => event.tick)).toEqual([SHRINK.startSeconds * 30])
      const damages = eventsOf(events, 'arena').filter((event) => event.side === 'a').map((event) => event.damage)
      expect(damages.every((damage, i) => i === 0 || damage > damages[i - 1]!)).toBe(true)
    }
    const early = FIGHTS.flatMap((events) => eventsOf(events, 'arena')).filter((e) => e.tick <= SHRINK.startSeconds * 30)
    expect(early).toEqual([])
  })
})

describe('lista de eventos', () => {
  it('começa em start, termina em end e fica em ordem de tempo', () => {
    for (const events of FIGHTS) {
      expect(events[0]!.type).toBe('start')
      expect(events.at(-1)!.type).toBe('end')
      expect(events.filter((event) => event.type === 'end')).toHaveLength(1)
      expect(events.every((event, i) => i === 0 || event.tick >= events[i - 1]!.tick)).toBe(true)
    }
  })

  it('a vida de cada evento bate com o dano e a cura', () => {
    for (const events of FIGHTS) {
      const start = eventsOf(events, 'start')[0]!
      const hp = { a: start.robots.a.maxHp, b: start.robots.b.maxHp }
      const other = (side: Side): Side => (side === 'a' ? 'b' : 'a')
      for (const event of events) {
        if (event.type === 'hit') hp[other(event.side)] -= event.damage
        else if (event.type === 'curse' || event.type === 'arena') hp[event.side] -= event.damage
        else if (event.type === 'heal') hp[event.side] += event.amount
        else continue
        const side = event.type === 'hit' ? other(event.side) : event.side
        expect(event.hp).toBe(Math.max(0, hp[side]))
        expect(hp[side]).toBeLessThanOrEqual(start.robots[side].maxHp)
      }
      const end = eventsOf(events, 'end')[0]!
      expect(end.hp).toEqual({ a: Math.max(0, hp.a), b: Math.max(0, hp.b) })
      expect(end.hp[end.winner] / start.robots[end.winner].maxHp).toBeGreaterThanOrEqual(
        end.hp[other(end.winner)] / start.robots[other(end.winner)].maxHp,
      )
    }
  })

  it('os eventos move bastam para refazer a posição, sem atravessar robô nem parede', () => {
    for (const events of FIGHTS) {
      const start = eventsOf(events, 'start')[0]!
      const end = eventsOf(events, 'end')[0]!
      const at = { a: { tick: 0, x: start.robots.a.x, v: 0 }, b: { tick: 0, x: start.robots.b.x, v: 0 } }
      const position = (side: Side, tick: number) => at[side].x + (at[side].v * (tick - at[side].tick)) / 30
      for (const event of eventsOf(events, 'move')) {
        expect(position(event.side, event.tick)).toBeCloseTo(event.x, 3)
        at[event.side] = event
      }
      expect(position('a', end.tick)).toBeCloseTo(end.x.a, 3)
      expect(position('b', end.tick)).toBeCloseTo(end.x.b, 3)
      expect(end.x.b - end.x.a).toBeGreaterThanOrEqual(BATTLE.minGap - 1e-9)
      expect(Math.max(-end.x.a, end.x.b)).toBeLessThanOrEqual(BATTLE.arenaHalfWidth)
    }
  })
})

describe('sistemas da luta', () => {
  it('robô acima do limite de energia não luta', () => {
    const heavy = build('gojou', 'gohan', 'luffy', 'midoriya', 'joutarou')
    expect(() => simulateBattle(heavy, B, 1)).toThrow('energia-excedida')
    expect(() => simulateBattle(A, heavy, 1)).toThrow('energia-excedida')
  })

  it('o Golpe Fusão só sai com a barra cheia e a zera', () => {
    let fusions = 0
    for (const events of FIGHTS) {
      const charge = { a: 0, b: 0 }
      let previous = { a: 0, b: 0 }
      for (const event of events) {
        if (event.type === 'charge') {
          previous = { ...charge }
          charge[event.side] = event.value
        } else if (event.type === 'windup' && event.source === 'fusao') {
          expect(previous[event.side]).toBe(100)
          expect(charge[event.side]).toBe(0)
          fusions++
        }
      }
    }
    expect(fusions).toBeGreaterThan(FIGHTS.length)
  })

  it('rivais no mesmo robô travam uma das duas peças, com fala; sem rivais, nunca', () => {
    const rivals = build('goku', 'nanami', 'sasuke', 'law', 'vegeta')
    const glitches = eventsOf(manyEvents(rivals, B), 'glitch')
    expect(glitches.length).toBeGreaterThan(20)
    expect(new Set(glitches.map((event) => event.slot))).toEqual(new Set(['cabeca', 'pernas']))
    expect(glitches.every((event) => event.side === 'a' && event.line.pt.length > 0 && event.line.en.length > 0)).toBe(true)
    expect(eventsOf(manyEvents(A, B), 'glitch')).toEqual([])
  })

  it('peça travada não ataca', () => {
    const rivals = build('goku', 'nanami', 'vegeta', 'law', 'midoriya')
    for (let seed = 0; seed < 40; seed++) {
      const events = simulateBattle(rivals, B, seed)
      for (const glitch of eventsOf(events, 'glitch').filter((event) => event.slot === 'bracoDireito')) {
        const attacks = events.filter(
          (e) => (e.type === 'windup' || e.type === 'hit') && e.side === 'a' && e.source === 'bracoDireito',
        )
        expect(attacks.filter((e) => e.tick > glitch.tick && e.tick < glitch.untilTick)).toEqual([])
      }
    }
  })

  it('cada classe de braço direito aplica o seu efeito', () => {
    const withArm = (arm: Parameters<typeof build>[2]) =>
      manyEvents(build('rukia', 'nanami', arm, 'gon', 'sanji'), B)
    const fromArm = (events: BattleEvent[]) =>
      events.filter((event) => 'source' in event && event.source === 'bracoDireito')

    expect(fromArm(withArm('shikamaru')).some((e) => e.type === 'curse' && e.side === 'b')).toBe(true)
    expect(fromArm(withArm('law')).some((e) => e.type === 'heal' && e.side === 'a')).toBe(true)
    expect(withArm('giyuu').some((e) => e.type === 'status' && e.side === 'b' && e.status === 'enfraquecido')).toBe(true)
    const chaos = fromArm(withArm('inosuke')).flatMap((e) => (e.type === 'chaos' && e.side === 'a' ? [e.label.pt] : []))
    expect(new Set(chaos).size).toBe(6)
  })

  it('escudo bloqueia, e quem usa arma no braço esquerdo nunca bloqueia', () => {
    const shield = build('rukia', 'goku', 'sasuke', 'giyuu', 'sanji')
    const weapon = build('rukia', 'goku', 'sasuke', 'trunks', 'sanji')
    const blockedOnA = (events: BattleEvent[]) => eventsOf(events, 'hit').filter((e) => e.side === 'b' && e.blocked)
    expect(blockedOnA(manyEvents(shield, B)).length).toBeGreaterThan(50)
    expect(blockedOnA(manyEvents(weapon, B))).toEqual([])
  })

  it('nenhum lado tem vantagem: robôs iguais ganham perto de metade', () => {
    let wins = 0
    for (let seed = 0; seed < 1500; seed++) {
      if (summarizeBattle(simulateBattle(A, A, seed)).winner === 'a') wins++
    }
    expect(wins / 1500).toBeGreaterThan(0.45)
    expect(wins / 1500).toBeLessThan(0.55)
  })

  it('robô bem mais forte quase sempre ganha', () => {
    const strong = build('gojou', 'usagi', 'zoro', 'luffy', 'sanji')
    const weak = build('zenitsu', 'sasuke', 'law', 'giyuu', 'shikamaru')
    const wins = Array.from({ length: 200 }, (_, seed) => summarizeBattle(simulateBattle(strong, weak, seed)))
    expect(wins.filter((summary) => summary.winner === 'a').length).toBeGreaterThan(140)
  })
})

describe('resumo da luta', () => {
  it('soma o dano por parte e aponta o destaque', () => {
    for (const events of FIGHTS) {
      const { sides } = summarizeBattle(events)
      for (const side of [sides.a, sides.b]) {
        const total = Object.values(side.damage).reduce((sum, value) => sum + value, 0)
        expect(total).toBe(side.totalDamage)
        if (side.highlight) {
          const parts = SLOT_IDS.map((slot) => side.damage[slot])
          expect(side.damage[side.highlight.slot]).toBe(Math.max(...parts))
        }
      }
    }
  })

  it('recusa uma lista cortada', () => {
    expect(() => summarizeBattle(simulateBattle(A, B, 1).slice(0, -1))).toThrow('incompleta')
    expect(() => summarizeBattle([])).toThrow('incompleta')
  })
})
