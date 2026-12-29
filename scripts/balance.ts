import { CLASS_IDS } from '../src/data/classes'
import { PILOT_BY_ID } from '../src/data/pilots'
import { SET_IDS } from '../src/data/sets'
import { SLOT_IDS } from '../src/data/slots'
import { simulateBattle } from '../src/game/battle/simulate'
import { summarizeBattle } from '../src/game/battle/summary'
import { activeSets } from '../src/game/parts'
import { randomBuild } from '../src/game/random-build'
import { createRng } from '../src/game/rng'

/** Faixa aceita de vitórias, em %. Fora dela o comando falha. */
const RANGE = [42, 58] as const

class Tally {
  private readonly counts = new Map<string, { wins: number; total: number }>()

  add(key: string, won: boolean): void {
    const entry = this.counts.get(key) ?? { wins: 0, total: 0 }
    entry.total += 1
    if (won) entry.wins += 1
    this.counts.set(key, entry)
  }

  /** Imprime a tabela e devolve quem ficou fora da faixa. */
  report(title: string, keys: readonly string[]): string[] {
    console.log(`\n${title}`)
    return keys.filter((key) => {
      const { wins, total } = this.counts.get(key) ?? { wins: 0, total: 0 }
      const rate = total > 0 ? (100 * wins) / total : 0
      const out = rate < RANGE[0] || rate > RANGE[1]
      console.log(`  ${key.padEnd(14)}${rate.toFixed(1).padStart(5)}%  ${String(total).padStart(6)} robôs${out ? '  <- fora da faixa' : ''}`)
      return out
    })
  }
}

const fights = Number(process.argv[2] ?? 12_000)
const level = Number(process.argv[3] ?? 1)
if (!Number.isInteger(fights) || fights < 1) throw new Error('Uso: npm run balance -- <lutas> <nível>')

const rng = createRng(77)
const classes = new Tally()
const sets = new Tally()
const seconds: number[] = []
for (let seed = 0; seed < fights; seed++) {
  const robots = { a: randomBuild(rng, 'A', level), b: randomBuild(rng, 'B', level) }
  const summary = summarizeBattle(simulateBattle(robots.a, robots.b, seed))
  seconds.push(summary.seconds)
  for (const side of ['a', 'b'] as const) {
    const won = summary.winner === side
    for (const slot of SLOT_IDS) classes.add(PILOT_BY_ID.get(robots[side].pilots[slot])?.classId ?? '?', won)
    for (const { set, share } of activeSets(robots[side].parts)) if (share === 1) sets.add(set, won)
  }
}

seconds.sort((x, y) => x - y)
const at = (share: number) => (seconds[Math.floor(share * (seconds.length - 1))] ?? 0).toFixed(1)
console.log(`${fights} lutas no nível ${level}. Duração: mínima ${at(0)} s, mediana ${at(0.5)} s, máxima ${at(1)} s`)
const outside = [...classes.report('Classes', CLASS_IDS), ...sets.report('Sets completos', SET_IDS)]
if (outside.length > 0) {
  console.error(`\nFora de ${RANGE[0]}% a ${RANGE[1]}%: ${outside.join(', ')}`)
  process.exitCode = 1
}
