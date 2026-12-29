import { PILOTS } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { MOUNT_OF, WEAPON_SLOTS, WEAPONS, weaponsOf, type WeaponSlot } from '@/data/weapons'
import type { RobotPart, RobotParts } from './parts'
import type { Rng } from './rng'
import { checkBuild, type RobotBuild } from './robot'
import { loadLimit, type RobotWeapon, type RobotWeapons } from './weapons'

const bySlot = <T>(make: () => T) => Object.fromEntries(SLOT_IDS.map((slot) => [slot, make()])) as Record<SlotId, T>

/** A arma mais leve de qualquer encaixe pesa isto. */
const LIGHTEST = 2

/** Quatro armas sorteadas que cabem na carga. A ordem do sorteio varia, para as pesadas também aparecerem. */
export function randomWeapons(rng: Rng, parts: RobotParts, level: number): RobotWeapons {
  const weapons: Partial<Record<WeaponSlot, RobotWeapon>> = {}
  const left = [...WEAPON_SLOTS]
  let room = loadLimit(parts)
  while (left.length > 0) {
    const slot = rng.pick(left)
    left.splice(left.indexOf(slot), 1)
    const id = rng.pick(weaponsOf(MOUNT_OF[slot]).filter((option) => WEAPONS[option].weight <= room - LIGHTEST * left.length))
    weapons[slot] = { id, level }
    room -= WEAPONS[id].weight
  }
  return weapons
}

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
    const parts = bySlot<RobotPart>(() => ({ set: fullSet ?? rng.pick(SET_IDS), level }))
    const build: RobotBuild = {
      name,
      levels: bySlot(() => level),
      parts,
      weapons: randomWeapons(rng, parts, level),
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
