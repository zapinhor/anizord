import { OPPONENTS } from '../src/data/opponents'
import { RULES } from '../src/data/economy'
import { PERK_IDS, type PerkId } from '../src/data/prestige'
import { simulateBattle } from '../src/game/battle/simulate'
import { summarizeBattle } from '../src/game/battle/summary'
import { boostOf, rivalBoost } from '../src/game/boost'
import { opponentBuild } from '../src/game/opponent-build'
import { randomBuild } from '../src/game/random-build'
import { createRng } from '../src/game/rng'

/** Chance de um robô qualquer, de cada nível, vencer cada fase da campanha. Com um número, no prestígio dele. */
const FIGHTS = 600
const prestige = Number(process.argv[2] ?? 0)
/** Pontos gastos primeiro no que entra na luta. */
const perks: Partial<Record<PerkId, number>> = {}
let points = prestige * RULES.prestigePoints
for (const id of PERK_IDS) {
  perks[id] = Math.min(points, RULES.perkMax)
  points -= perks[id]
}
console.log('Fase  nv.1  nv.2  nv.3  nv.4  nv.5')
for (const opponent of OPPONENTS) {
  const rates = [1, 2, 3, 4, 5].map((level) => {
    const rng = createRng(opponent.stage)
    let wins = 0
    for (let seed = 0; seed < FIGHTS; seed++) {
      const mine = { ...randomBuild(rng, 'A', level), boost: boostOf(perks) }
      if (summarizeBattle(simulateBattle(mine, { ...opponentBuild(opponent), boost: rivalBoost(prestige) }, seed)).winner === 'a') wins++
    }
    return `${Math.round((100 * wins) / FIGHTS)}%`.padStart(6)
  })
  console.log(String(opponent.stage).padStart(4), ...rates.map((rate) => rate.slice(1)))
}
