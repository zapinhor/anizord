import { PILOTS } from '@/data/pilots'
import type { Rng } from './rng'
import { checkBuild, type RobotBuild } from './robot'

/** Robô aleatório que respeita todas as regras, para testes e balanceamento. */
export function randomBuild(rng: Rng, name = 'Aleatório'): RobotBuild {
  for (;;) {
    const pool = PILOTS.map((pilot) => pilot.id)
    const draw = (): number => {
      const id = rng.pick(pool)
      pool.splice(pool.indexOf(id), 1)
      return id
    }
    const build: RobotBuild = {
      name,
      pilots: {
        cabeca: draw(),
        tronco: draw(),
        bracoDireito: draw(),
        bracoEsquerdo: draw(),
        pernas: draw(),
      },
    }
    if (checkBuild(build).length === 0) return build
  }
}
