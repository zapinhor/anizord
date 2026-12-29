import { describe, expect, it } from 'vitest'
import { ENERGY } from '@/data/balance'
import { RARITIES } from '@/data/rarities'
import { SLOT_IDS } from '@/data/slots'
import { autoName, fusionName, syllablesOf } from '@/game/naming'
import { buildProfile } from '@/game/profile'
import { randomBuild } from '@/game/random-build'
import { checkBuild, energyUse, requireCrew, type RobotBuild } from '@/game/robot'
import { createRng } from '@/game/rng'
import { activeRivalries, animeSync, hasTotalChaos } from '@/game/synergy'
import { build } from './helpers/builds'

const crew = (...names: Parameters<typeof build>) => requireCrew(build(...names))

describe('gerador com seed', () => {
  it('repete a sequência com a mesma seed e muda com outra', () => {
    const draw = (seed: number) => {
      const rng = createRng(seed)
      return Array.from({ length: 20 }, () => rng.next())
    }
    expect(draw(7)).toEqual(draw(7))
    expect(draw(7)).not.toEqual(draw(8))
    expect(draw(7).every((value) => value >= 0 && value < 1)).toBe(true)
  })

  it.each([Number.NaN, 1.5, Number.POSITIVE_INFINITY])('recusa a seed %d', (seed) => {
    expect(() => createRng(seed)).toThrow(RangeError)
  })
})

describe('limite de energia', () => {
  it('não cobra o tronco e soma o bônus dele ao limite', () => {
    const team = crew('rukia', 'nanami', 'sasuke', 'law', 'midoriya')
    const cost = SLOT_IDS.filter((slot) => slot !== 'tronco').reduce((sum, slot) => sum + RARITIES[team[slot].rarity].cost, 0)
    const limit = ENERGY.base + ENERGY.torsoBonus[team.tronco.rarity]
    expect(energyUse(team)).toEqual({ cost, limit, fits: true })
  })

  it.each([
    ['comum', 'lee', 16],
    ['raro', 'gohan', 17],
    ['épico', 'joutarou', 18],
    ['lendário', 'usagi', 19],
  ] as const)('tronco %s dá o limite certo', (_rarity, torso, limit) => {
    expect(energyUse(crew('goku', torso, 'sasuke', 'law', 'sanji')).limit).toBe(limit)
  })

  it('aceita o custo igual ao limite e bloqueia um ponto acima', () => {
    // Limite 17: 6 + 6 + 3 + 2 passa, 6 + 6 + 3 + 3 não.
    expect(checkBuild(build('gojou', 'gohan', 'luffy', 'law', 'lee'))).toEqual([])
    expect(checkBuild(build('gojou', 'gohan', 'luffy', 'law', 'sanji'))).toEqual([
      { code: 'energia-excedida', cost: 18, limit: 17 },
    ])
  })

  it('aponta piloto repetido e desconhecido', () => {
    expect(checkBuild(build('goku', 'gohan', 'goku', 'law', 'lee'))).toEqual([
      { code: 'piloto-repetido', slot: 'bracoDireito' },
    ])
    const base = build('goku', 'gohan', 'sasuke', 'law', 'sanji')
    const unknown: RobotBuild = { ...base, pilots: { ...base.pilots, pernas: 999_999_999 } }
    expect(checkBuild(unknown)).toEqual([{ code: 'piloto-desconhecido', slot: 'pernas' }])
  })

  it('o sorteio de robôs só devolve robôs válidos', () => {
    const rng = createRng(1)
    for (let i = 0; i < 300; i++) expect(checkBuild(randomBuild(rng))).toEqual([])
  })
})

describe('sincronia', () => {
  it.each([
    [2, 0.08, build('goku', 'gohan', 'sasuke', 'law', 'midoriya')],
    [3, 0.15, build('goku', 'gohan', 'trunks', 'law', 'midoriya')],
    [4, 0.15, build('goku', 'gohan', 'trunks', 'piccolo', 'midoriya')],
    [5, 0.3, build('goku', 'gohan', 'trunks', 'piccolo', 'vegeta')],
  ])('%i pilotos do mesmo anime dão +%d', (pilots, bonus, robot) => {
    expect(animeSync(requireCrew(robot))).toEqual({ animeId: 813, pilots, bonus })
  })

  it('não dá bônus com cinco animes diferentes', () => {
    expect(animeSync(crew('goku', 'nanami', 'sasuke', 'law', 'midoriya'))).toBeNull()
  })

  it('conta só o maior grupo', () => {
    expect(animeSync(crew('goku', 'gohan', 'trunks', 'law', 'sanji'))).toMatchObject({ pilots: 3, bonus: 0.15 })
  })

  it('aumenta vida e dano', () => {
    const pair = buildProfile(build('goku', 'gohan', 'sasuke', 'law', 'midoriya'))
    const trio = buildProfile(build('goku', 'gohan', 'trunks', 'law', 'midoriya'))
    const full = buildProfile(build('goku', 'gohan', 'trunks', 'piccolo', 'vegeta'))
    expect(full.maxHp / pair.maxHp).toBeCloseTo(1.3 / 1.08, 2)
    // A dupla e o trio têm cinco classes: Caos Total soma 10% de dano.
    expect(full.damage / pair.damage).toBeCloseTo(1.3 / 1.08 / 1.1)
    expect(trio.damage / pair.damage).toBeCloseTo(1.15 / 1.08)
  })

  it('Caos Total exige cinco classes diferentes', () => {
    expect(hasTotalChaos(crew('rukia', 'nanami', 'sasuke', 'law', 'midoriya'))).toBe(true)
    expect(hasTotalChaos(crew('rukia', 'nanami', 'sasuke', 'law', 'gohan'))).toBe(false)
  })

  it('encontra rivais em qualquer encaixe, inclusive duas brigas no mesmo robô', () => {
    expect(activeRivalries(crew('naruto', 'gohan', 'goku', 'law', 'sasuke')).map((r) => r.slots)).toEqual([
      ['cabeca', 'pernas'],
    ])
    expect(activeRivalries(crew('naruto', 'itachi', 'goku', 'law', 'sasuke'))).toHaveLength(2)
    expect(activeRivalries(crew('naruto', 'gohan', 'goku', 'law', 'midoriya'))).toEqual([])
  })
})

describe('nome automático', () => {
  it('separa sílabas', () => {
    expect(syllablesOf('Sasuke')).toEqual(['sa', 'su', 'ke'])
    expect(syllablesOf('Armin')).toEqual(['ar', 'min'])
    expect(syllablesOf('Luffy')).toEqual(['lu', 'ffy'])
  })

  it('mistura cabeça, braço direito e pernas, sempre igual', () => {
    const names = ['rukia', 'nanami', 'sasuke', 'law', 'midoriya'] as const
    expect(autoName(crew(...names))).toBe('Rusuku')
    expect(autoName(crew(...names))).toBe('Rusuku')
  })

  it('dá um nome legível para qualquer robô', () => {
    const rng = createRng(5)
    for (let i = 0; i < 500; i++) {
      expect(autoName(requireCrew(randomBuild(rng)))).toMatch(/^[A-Z][a-z]{2,14}$/)
    }
  })

  it('o Golpe Fusão junta as classes do braço direito e da cabeça', () => {
    expect(fusionName(crew('midoriya', 'nanami', 'sasuke', 'law', 'rukia'))).toEqual({
      pt: 'Marretada Turbinada',
      en: 'Turbo Hammer',
    })
  })
})
