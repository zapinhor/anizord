import { describe, expect, it } from 'vitest'
import { BATTLE_VERSION } from '@/data/balance'
import { simulateBattle } from '@/game/battle/simulate'
import { summarizeBattle } from '@/game/battle/summary'
import { randomBuild } from '@/game/random-build'
import { createRng } from '@/game/rng'
import { toSnapshot } from '@/game/snapshot'
import { checkFight } from '../scripts/lib/check-fight'

describe('auditoria das lutas', () => {
  const rng = createRng(11)
  const [a, b] = [randomBuild(rng), randomBuild(rng)]
  const winner = summarizeBattle(simulateBattle(a, b, 77)).winner
  const [strong, weak] = winner === 'a' ? [a, b] : [b, a]
  const row = (mine: typeof a, theirs: typeof a, seed: number) => ({ status: 'vitoria', version: BATTLE_VERSION, seed, robot_a: toSnapshot(mine), robot_b: toSnapshot(theirs) })
  const seedFor = (mine: typeof a, theirs: typeof a, wanted: 'a' | 'b') => {
    for (let seed = 1; seed < 500; seed += 1) if (summarizeBattle(simulateBattle(mine, theirs, seed)).winner === wanted) return seed
    throw new Error('nenhuma semente serviu')
  }

  it('aceita a vitória que a simulação confirma', () => {
    expect(checkFight(row(strong, weak, seedFor(strong, weak, 'a')))).toBe('certa')
  })

  it('acusa a vitória que a simulação nega', () => {
    const seed = seedFor(weak, strong, 'b')
    expect(checkFight(row(weak, strong, seed))).toBe('falsa')
    expect(checkFight({ ...row(weak, strong, seed), status: 'derrota' })).toBe('certa')
  })

  it('confere o palpite pelo vencedor que o navegador disse', () => {
    const seed = seedFor(weak, strong, 'b')
    const guess = { ...row(weak, strong, seed), guess: true, winner: 'b' }
    expect(checkFight(guess)).toBe('certa')
    expect(checkFight({ ...guess, winner: 'a' })).toBe('falsa')
  })

  it('separa o que não dá para refazer', () => {
    expect(checkFight({ ...row(a, b, 1), version: -1 })).toBe('outra-versao')
    expect(checkFight({ ...row(a, b, 1), robot_a: null })).toBe('robo-invalido')
  })
})
