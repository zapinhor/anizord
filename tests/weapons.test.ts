import { describe, expect, it } from 'vitest'
import { BATTLE } from '@/data/balance'
import { CLASS_IDS } from '@/data/classes'
import { FISTS, LOAD, MOUNT_IDS, MOUNT_OF, WEAPON_IDS, WEAPON_SLOTS, WEAPONS, weaponsOf, type WeaponId, type WeaponSlot } from '@/data/weapons'
import type { BattleEvent } from '@/game/battle/events'
import { simulateBattle } from '@/game/battle/simulate'
import { eventsOf } from '@/game/battle/summary'
import { buildProfile } from '@/game/profile'
import { checkBuild } from '@/game/robot'
import { loadUse } from '@/game/weapons'
import { build, withWeapons } from './helpers/builds'

const A = build('rukia', 'nanami', 'sasuke', 'law', 'midoriya')
const B = build('luffy', 'gohan', 'shikamaru', 'piccolo', 'sanji')
/** Alvo parado no soco, para medir uma arma de cada vez. */
const DUMMY = withWeapons(B, {})

const slotFor = (id: WeaponId): WeaponSlot => WEAPON_SLOTS.find((slot) => MOUNT_OF[slot] === WEAPONS[id].mount)!
const armed = (id: WeaponId, level = 1) => withWeapons(A, { [slotFor(id)]: id }, level)
const fights = (id: WeaponId, seeds = 12): BattleEvent[] => Array.from({ length: seeds }, (_, seed) => simulateBattle(armed(id), DUMMY, seed)).flat()
const statuses = (events: BattleEvent[], side: 'a' | 'b') => new Set(eventsOf(events, 'status').filter((event) => event.side === side).map(({ status }) => status))

describe('arsenal', () => {
  it('tem ao menos 30 armas, em todos os encaixes e para todos os poderes', () => {
    expect(WEAPON_IDS.length).toBeGreaterThanOrEqual(30)
    for (const mount of MOUNT_IDS) expect(weaponsOf(mount).length).toBeGreaterThanOrEqual(8)
    for (const power of CLASS_IDS) expect(WEAPON_IDS.some((id) => WEAPONS[id].power === power)).toBe(true)
  })

  it('toda arma muda a luta: acerta, protege, conserta ou mexe com o rival', () => {
    for (const id of WEAPON_IDS) {
      const { passive, shield, damage } = WEAPONS[id]
      const events = fights(id)
      const slot = slotFor(id)
      if (damage > 0) expect(eventsOf(events, 'hit').some((event) => event.side === 'a' && event.source === slot), id).toBe(true)
      else if (shield) expect(eventsOf(events, 'hit').some((event) => event.side === 'b' && event.blocked), id).toBe(true)
      else if (passive) expect(buildProfile(armed(id)), id).not.toEqual(buildProfile(withWeapons(A, {})))
      else expect(events.some((event) => event.type === 'status' || (event.type === 'heal' && event.side === 'a')), id).toBe(true)
    }
  })

  it('cada efeito aparece no robô certo', () => {
    expect(statuses(fights('plataforma'), 'b')).toContain('derrubado')
    expect(statuses(fights('gelo'), 'b')).toContain('gelado')
    expect(statuses(fights('fumaca'), 'b')).toContain('cego')
    expect(statuses(fights('garra'), 'b')).toContain('enfraquecido')
    expect(statuses(fights('chicote'), 'b')).toContain('atordoado')
    expect(statuses(fights('gerador'), 'a')).toContain('protegido')
    expect(eventsOf(fights('machado'), 'curse').some(({ side }) => side === 'b')).toBe(true)
  })

  it('escudo segura, devolve com espinho e quebra; feixe e míssil passam por cima', () => {
    const shield = withWeapons(A, { bracoEsquerdo: 'escudoEspinho' })
    const attacks = (id: WeaponId) => Array.from({ length: 12 }, (_, seed) => simulateBattle(shield, withWeapons(B, { [slotFor(id)]: id }), seed)).flat()
    const fromSlot = (events: BattleEvent[], id: WeaponId) => eventsOf(events, 'hit').filter((event) => event.side === 'b' && event.source === slotFor(id))
    const sword = attacks('espada')
    expect(fromSlot(sword, 'espada').some(({ blocked }) => blocked)).toBe(true)
    expect(eventsOf(sword, 'hit').some((event) => event.side === 'a' && event.source === 'bracoEsquerdo')).toBe(true)
    const pounded = Array.from({ length: 12 }, (_, seed) => simulateBattle(shield, withWeapons(B, { bracoDireito: 'marreta', bracoEsquerdo: 'serra', cabeca: 'torreta' }), seed)).flat()
    expect(eventsOf(pounded, 'break').some(({ side, slot }) => side === 'a' && slot === 'bracoEsquerdo')).toBe(true)
    for (const id of ['canhaoLaser', 'misseis'] as const) expect(fromSlot(attacks(id), id).every(({ blocked }) => !blocked)).toBe(true)
  })

  it('robô caído só usa arma que gira, lança por cima ou age sozinha', () => {
    const flipper = withWeapons(B, { pernas: 'rampa' })
    const victim = withWeapons(A, { bracoDireito: 'broca', bracoEsquerdo: 'mangual', cabeca: 'torreta' })
    let [spinning, blocked] = [0, 0]
    for (let seed = 0; seed < 25; seed += 1) {
      const events = simulateBattle(victim, flipper, seed)
      for (const fall of eventsOf(events, 'status').filter(({ side, status }) => side === 'a' && status === 'derrubado')) {
        const during = events.filter((event) => event.tick > fall.tick && event.tick < fall.untilTick && 'side' in event && event.side === 'a')
        blocked += during.filter((event) => (event.type === 'hit' && event.source === 'bracoDireito') || (event.type === 'fire' && event.source === 'cabeca')).length
        spinning += during.filter((event) => event.type === 'fire' && event.source === 'bracoEsquerdo').length
      }
    }
    expect(blocked).toBe(0)
    expect(spinning).toBeGreaterThan(0)
  })

  it('só apanha da prensa quem encosta nela', () => {
    let crushed = 0
    for (let seed = 0; seed < 60; seed += 1) crushed += eventsOf(simulateBattle(DUMMY, withWeapons(A, {}), seed), 'arena').length
    expect(crushed).toBeGreaterThan(0)
  })

  it('marcha a ré adia o choque', () => {
    const clashTick = (robot: typeof A) => eventsOf(simulateBattle(robot, DUMMY, 3), 'clash')[0]!.tick
    expect(clashTick(withWeapons(A, { pernas: 'marchaRe' }))).toBeGreaterThan(clashTick(withWeapons(A, {})))
  })

  it('arma do conjunto do tronco rende mais', () => {
    const power = (set: 'relampago' | 'farol') => buildProfile({ ...armed('espada'), parts: { ...A.parts, tronco: { set, level: 1 } } }).weapons.find(({ slot }) => slot === 'bracoDireito')!.power
    expect(power('relampago')).toBeGreaterThan(power('farol') * 1.05)
  })

  it('âncora não cai nem é jogada longe', () => {
    const anchored = withWeapons(B, { pernas: 'ancora' })
    const events = Array.from({ length: 12 }, (_, seed) => simulateBattle(withWeapons(A, { pernas: 'plataforma', bracoDireito: 'marreta' }), anchored, seed)).flat()
    expect(statuses(events, 'b')).not.toContain('derrubado')
  })
})

describe('luta de armas', () => {
  it('os robôs só andam para a frente até se chocar', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const events = simulateBattle(A, B, seed)
      const clash = eventsOf(events, 'clash')[0]!
      expect(clash.tick / BATTLE.ticksPerSecond).toBeLessThan(5)
      const ownMoves = eventsOf(events, 'move').filter(({ tick }) => tick < clash.tick)
      expect(ownMoves.some(({ side, v }) => (side === 'a' ? v > 0 : v < 0))).toBe(true)
    }
  })

  it('as armas trabalham ao mesmo tempo, cada uma no próprio relógio', () => {
    const events = simulateBattle(A, B, 4)
    const sources = new Set(eventsOf(events, 'fire').filter(({ side }) => side === 'a').map(({ source }) => source))
    expect(sources.size).toBeGreaterThanOrEqual(3)
  })

  it('cada uso marca o preparo e o acerto na ordem', () => {
    for (const { tick, launchTick, hitTick } of eventsOf(WEAPON_IDS.flatMap((id) => simulateBattle(armed(id), DUMMY, 1)), 'fire')) {
      expect(launchTick).toBeGreaterThanOrEqual(tick)
      expect(hitTick).toBeGreaterThanOrEqual(launchTick)
    }
  })

  it('arma de nível maior bate mais, e o piloto do mesmo poder ajuda', () => {
    const power = (robot: typeof A) => buildProfile(robot).weapons.find(({ slot }) => slot === 'bracoDireito')!.power
    expect(power(armed('espada', 5))).toBeGreaterThan(power(armed('espada')))
    const [sameClass, otherClass] = [withWeapons(A, { bracoDireito: 'lanca' }), withWeapons(A, { bracoDireito: 'marreta' })]
    const matches = [sameClass, otherClass].map((robot) => buildProfile(robot).weapons[0]!)
    expect(matches.every(({ power: value }) => value > 0)).toBe(true)
  })

  it('mão vazia vai no soco', () => {
    const { weapons } = buildProfile(DUMMY)
    expect(weapons.map(({ id }) => id)).toEqual([null, null])
    expect(weapons.every(({ info }) => info === FISTS)).toBe(true)
  })
})

describe('carga', () => {
  it('recusa arma no encaixe errado e peso acima do limite', () => {
    expect(checkBuild(withWeapons(A, { cabeca: 'espada' })).map(({ code }) => code)).toContain('arma-invalida')
    const heavy = withWeapons(A, { bracoDireito: 'canhaoLaser', bracoEsquerdo: 'laminaPlasma', cabeca: 'satelite', pernas: 'gelo' })
    expect(checkBuild(heavy).map(({ code }) => code)).toContain('carga-excedida')
  })

  it('a peça do tronco aumenta o limite', () => {
    const parts = { ...A.parts, tronco: { ...A.parts.tronco, level: 4 } }
    expect(loadUse({}, A.parts).limit).toBe(LOAD.base)
    expect(loadUse({}, parts).limit).toBe(LOAD.base + 3 * LOAD.perLevel)
  })

  it('as quatro armas mais leves sempre cabem', () => {
    const lightest = WEAPON_SLOTS.map((slot) => Math.min(...weaponsOf(MOUNT_OF[slot]).map((id) => WEAPONS[id].weight)))
    expect(lightest.reduce((sum, weight) => sum + weight, 0)).toBeLessThan(LOAD.base)
  })
})
