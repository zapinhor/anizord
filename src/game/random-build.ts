import { PILOTS } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotPart } from './parts'
import type { Rng } from './rng'
import { checkBuild, type RobotBuild } from './robot'

const bySlot = <T>(make: () => T) => Object.fromEntries(SLOT_IDS.map((slot) => [slot, make()])) as Record<SlotId, T>

/**
 * Robô aleatório que respeita todas as regras, para testes e balanceamento.
 * Metade sai com o set completo e metade com peças misturadas, tudo no mesmo nível.
 */
export function randomBuild(rng: Rng, name = 'Aleatório', level = 1): RobotBuild {
  for (;;) {
    const pool = PILOTS.map((pilot) => pilot.id)
    const draw = (): number => {
      const id = rng.pick(pool)
      pool.splice(pool.indexOf(id), 1)
      return id
    }
    const fullSet = rng.chance(0.5) ? rng.pick(SET_IDS) : null
    const build: RobotBuild = {
      name,
      levels: bySlot(() => level),
      parts: bySlot<RobotPart>(() => ({ set: fullSet ?? rng.pick(SET_IDS), level })),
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
