import { describe, expect, it } from 'vitest'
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
    // Tronco Raro (+3); cabeça 3, braços 2 e 2, pernas 6.
    expect(energyUse(crew('armin', 'nanami', 'sasuke', 'law', 'levi'))).toEqual({ cost: 13, limit: 17, fits: true })
  })

  it.each([
    ['comum', 'gohan', 16],
    ['raro', 'nanami', 17],
    ['épico', 'mikasa', 18],
    ['lendário', 'eren', 19],
  ] as const)('tronco %s dá o limite certo', (_rarity, torso, limit) => {
    expect(energyUse(crew('goku', torso, 'sasuke', 'law', 'sanji')).limit).toBe(limit)
  })

  it('aceita o custo igual ao limite e bloqueia um ponto acima', () => {
    // Limite 16: 6 + 6 + 2 + 2 passa, 6 + 6 + 3 + 2 não.
    expect(checkBuild(build('gojou', 'gohan', 'luffy', 'law', 'sanji'))).toEqual([])
    expect(checkBuild(build('gojou', 'gohan', 'luffy', 'nezuko', 'sanji'))).toEqual([
      { code: 'energia-excedida', cost: 17, limit: 16 },
    ])
  })

  it('aponta piloto repetido e desconhecido', () => {
    expect(checkBuild(build('goku', 'gohan', 'goku', 'law', 'sanji'))).toEqual([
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
    [2, 0.08, build('goku', 'gohan', 'sasuke', 'law', 'levi')],
    [3, 0.15, build('goku', 'gohan', 'trunks', 'law', 'levi')],
    [4, 0.15, build('goku', 'gohan', 'trunks', 'piccolo', 'levi')],
    [5, 0.3, build('goku', 'gohan', 'trunks', 'piccolo', 'vegeta')],
  ])('%i pilotos do mesmo anime dão +%d', (pilots, bonus, robot) => {
    expect(animeSync(requireCrew(robot))).toEqual({ animeId: 813, pilots, bonus })
  })

  it('não dá bônus com cinco animes diferentes', () => {
    expect(animeSync(crew('goku', 'nanami', 'sasuke', 'law', 'levi'))).toBeNull()
  })

  it('conta só o maior grupo', () => {
    expect(animeSync(crew('goku', 'gohan', 'trunks', 'law', 'sanji'))).toMatchObject({ pilots: 3, bonus: 0.15 })
  })

  it('aumenta vida e dano', () => {
    const pair = buildProfile(build('goku', 'gohan', 'sasuke', 'law', 'levi'))
    const trio = buildProfile(build('goku', 'gohan', 'trunks', 'law', 'levi'))
    const full = buildProfile(build('goku', 'gohan', 'trunks', 'piccolo', 'vegeta'))
    expect(full.maxHp / pair.maxHp).toBeCloseTo(1.3 / 1.08, 2)
    // A dupla e o trio têm cinco classes: Caos Total soma 10% de dano.
    expect(full.damage / pair.damage).toBeCloseTo(1.3 / 1.08 / 1.1)
    expect(trio.damage / pair.damage).toBeCloseTo(1.15 / 1.08)
  })

  it('Caos Total exige cinco classes diferentes', () => {
    expect(hasTotalChaos(crew('armin', 'nanami', 'sasuke', 'law', 'levi'))).toBe(true)
    expect(hasTotalChaos(crew('armin', 'nanami', 'sasuke', 'law', 'gohan'))).toBe(false)
  })

  it('encontra rivais em qualquer encaixe, inclusive duas brigas no mesmo robô', () => {
    expect(activeRivalries(crew('naruto', 'gohan', 'goku', 'law', 'sasuke')).map((r) => r.slots)).toEqual([
      ['cabeca', 'pernas'],
    ])
    expect(activeRivalries(crew('naruto', 'itachi', 'goku', 'law', 'sasuke'))).toHaveLength(2)
    expect(activeRivalries(crew('naruto', 'gohan', 'goku', 'law', 'levi'))).toEqual([])
  })
})

describe('nome automático', () => {
  it('separa sílabas', () => {
    expect(syllablesOf('Sasuke')).toEqual(['sa', 'su', 'ke'])
    expect(syllablesOf('Armin')).toEqual(['ar', 'min'])
    expect(syllablesOf('Luffy')).toEqual(['lu', 'ffy'])
  })

  it('mistura cabeça, braço direito e pernas, sempre igual', () => {
    const names = ['armin', 'nanami', 'sasuke', 'law', 'levi'] as const
    expect(autoName(crew(...names))).toBe('Arsuvi')
    expect(autoName(crew(...names))).toBe('Arsuvi')
  })

  it('dá um nome legível para qualquer robô', () => {
    const rng = createRng(5)
    for (let i = 0; i < 500; i++) {
      expect(autoName(requireCrew(randomBuild(rng)))).toMatch(/^[A-Z][a-z]{2,14}$/)
    }
  })

  it('o Golpe Fusão junta as classes do braço direito e da cabeça', () => {
    expect(fusionName(crew('levi', 'nanami', 'sasuke', 'law', 'armin'))).toEqual({
      pt: 'Marretada Turbinada',
      en: 'Turbo Hammer',
    })
  })
})
