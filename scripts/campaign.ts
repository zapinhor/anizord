import { OPPONENTS } from '../src/data/opponents'
import { simulateBattle } from '../src/game/battle/simulate'
import { summarizeBattle } from '../src/game/battle/summary'
import { opponentBuild } from '../src/game/opponent-build'
import { randomBuild } from '../src/game/random-build'
import { createRng } from '../src/game/rng'

/** Chance de um robô qualquer, de cada nível, vencer cada fase da campanha. */
const FIGHTS = 600
console.log('Fase  nv.1  nv.2  nv.3  nv.4  nv.5')
for (const opponent of OPPONENTS) {
  const rates = [1, 2, 3, 4, 5].map((level) => {
    const rng = createRng(opponent.stage)
    let wins = 0
    for (let seed = 0; seed < FIGHTS; seed++) {
      if (summarizeBattle(simulateBattle(randomBuild(rng, 'A', level), opponentBuild(opponent), seed)).winner === 'a') wins++
    }
    return `${Math.round((100 * wins) / FIGHTS)}%`.padStart(6)
  })
  console.log(String(opponent.stage).padStart(4), ...rates.map((rate) => rate.slice(1)))
}
