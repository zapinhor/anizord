import { describe, expect, it } from 'vitest'
import { decodeChallenge, encodeChallenge } from '@/game/challenge'
import { build, withPilotLevel, withWeapons } from './helpers/builds'

const robot = { ...withPilotLevel(build('kakashi', 'nanami', 'sasuke', 'law', 'sanji'), 3), name: "Zé d'Água" }
type Entry = [pilot: number, pilotLevel: number, part: string, partLevel: number]
const pack = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
const unpack = () => JSON.parse(Buffer.from(encodeChallenge(robot), 'base64url').toString()) as [string, Entry, Entry, Entry, Entry, Entry]

describe('link de desafio', () => {
  it('leva o robô inteiro e volta igual', () => {
    const code = encodeChallenge(robot)
    expect(code).toMatch(/^[\w-]+$/)
    expect(code.length).toBeLessThan(400)
    expect(decodeChallenge(code)).toEqual(robot)
  })

  it('leva as armas e a afinação', () => {
    const armed = { ...withWeapons(robot, { bracoDireito: 'espada', cabeca: 'drone' }, 2), name: 'Afinado' }
    const tuned = { ...armed, weapons: { ...armed.weapons, bracoDireito: { id: 'espada' as const, level: 2, tune: 7 } } }
    expect(decodeChallenge(encodeChallenge(tuned))).toEqual(tuned)
    const cheat = { ...tuned, weapons: { bracoDireito: { id: 'espada' as const, level: 2, tune: 99 } } }
    expect(decodeChallenge(encodeChallenge(cheat))).toBeNull()
  })

  it('leva os kits e o prestígio, e recusa bônus impossível', () => {
    const better = { ...robot, parts: { ...robot.parts, tronco: { ...robot.parts.tronco, tune: 6 }, cabeca: { ...robot.parts.cabeca, tune: 2 } }, boost: { mao: 10, energia: 4 } }
    expect(decodeChallenge(encodeChallenge(better))).toEqual(better)
    expect(decodeChallenge(encodeChallenge({ ...better, boost: { mao: 500 } }))).toBeNull()
    expect(decodeChallenge(encodeChallenge({ ...better, parts: { ...better.parts, tronco: { ...better.parts.tronco, tune: 50 } } }))).toBeNull()
    for (const extras of [[], [0, 0, 0, 0, 0, 0], [-2, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1.5, 0], ['x', 0, 0, 0, 0, 0, 0], 'x']) expect(decodeChallenge(pack([...unpack(), extras]))).toBeNull()
  })

  it.each(['', 'x', '%%%', 'a'.repeat(701), pack(null), pack({}), pack(['Nome']), pack('texto')])('recusa código estranho: %j', (code) => {
    expect(decodeChallenge(code)).toBeNull()
  })

  it.each<[string, (data: ReturnType<typeof unpack>) => void]>([
    ['nome com HTML', (data) => (data[0] = '<img src=x>')],
    ['piloto que não existe', (data) => (data[1][0] = 999_999_999)],
    ['piloto repetido', (data) => (data[1][0] = data[2][0])],
    ['nível acima do máximo', (data) => (data[1][1] = 99)],
    ['nível quebrado', (data) => (data[1][3] = 1.5)],
    ['peça no encaixe errado', (data) => (data[1][2] = 'farol:pernas')],
    ['energia demais', (data) => [127691, 0, 40, 27, 73935].forEach((id, index) => { const entry = data[index + 1] as [number, ...unknown[]] | undefined; if (id && entry) entry[0] = id })],
  ])('recusa %s', (_label, damage) => {
    const data = unpack()
    damage(data)
    expect(decodeChallenge(pack(data))).toBeNull()
  })
})
