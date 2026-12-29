import { describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { BOOST_IDS } from '@/data/prestige'
import { boostOf, readBoost, rivalBoost } from '@/game/boost'
import { buildProfile } from '@/game/profile'
import { build, withWeapons } from './helpers/builds'

const robot = withWeapons(build('kakashi', 'nanami', 'sasuke', 'law', 'sanji'), { bracoDireito: 'espada', cabeca: 'drone' }, 1)
const plain = buildProfile(robot)
const powerOf = (profile: typeof plain, slot: string) => profile.weapons.find((weapon) => weapon.slot === slot)?.power ?? 0

describe('bônus de prestígio', () => {
  it('cada melhoria mexe só no que promete', () => {
    const hands = buildProfile({ ...robot, boost: { mao: 10 } })
    expect(powerOf(hands, 'bracoDireito') / powerOf(plain, 'bracoDireito')).toBeCloseTo(1.1)
    expect(powerOf(hands, 'cabeca')).toBe(powerOf(plain, 'cabeca'))
    expect(hands.maxHp).toBe(plain.maxHp)
    const hull = buildProfile({ ...robot, boost: { casco: 10 } })
    expect(hull.maxHp / plain.maxHp).toBeCloseTo(1.1, 2)
    expect(hull.attack).toBe(plain.attack)
    expect(buildProfile({ ...robot, boost: { energia: 20 } }).fusionRate / plain.fusionRate).toBeCloseTo(1.2)
  })

  it('renda e prêmio não entram na luta', () => {
    expect(boostOf({ renda: 5, premio: 5 })).toEqual({})
    expect(boostOf({ mao: 2, energia: 1 })).toEqual({ mao: 4, energia: 4 })
  })

  it('o rival cresce por igual, e o bônus máximo de cada lado é aceito', () => {
    expect(rivalBoost(0)).toEqual({})
    expect(Object.keys(rivalBoost(2))).toEqual([...BOOST_IDS])
    const best = boostOf(Object.fromEntries(BOOST_IDS.map((id) => [id, RULES.perkMax])))
    for (const boost of [best, rivalBoost(RULES.maxPrestige)]) expect(readBoost(boost)).toEqual(boost)
  })

  it.each([null, [], 'x', { mao: 999 }, { mao: -1 }, { mao: 1.5 }, { voar: 2 }])('recusa %j', (value) => expect(readBoost(value)).toBeNull())
})
