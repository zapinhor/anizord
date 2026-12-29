import type { SetId } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { WeaponId, WeaponSlot } from '@/data/weapons'
import type { RobotPart } from '@/game/parts'
import type { RobotBuild } from '@/game/robot'

/** Ids do AniList usados nos testes. */
export const ID = {
  itachi: 14, kakashi: 85, naruto: 17, sasuke: 13, shikamaru: 2007, lee: 306,
  luffy: 40, zoro: 62, robin: 61, sanji: 305, law: 13767,
  goku: 246, vegeta: 913, trunks: 2707, gohan: 2093, piccolo: 914,
  killua: 27, midoriya: 89028, joutarou: 4003, gon: 30, rukia: 6, usagi: 2030,
  zenitsu: 129131, inosuke: 129130, giyuu: 130050, nezuko: 127518,
  gojou: 127691, yuuji: 127212, megumi: 126635, nanami: 133704,
} as const

type PilotName = keyof typeof ID

const everySlot = <T>(value: T) => Object.fromEntries(SLOT_IDS.map((slot) => [slot, value])) as Record<SlotId, T>

/** Mesmo robô com todas as peças de um set. */
export function withSet(robot: RobotBuild, set: SetId, level = 1): RobotBuild {
  return { ...robot, parts: everySlot<RobotPart>({ set, level }) }
}

/** Mesmo robô só com estas armas. */
export function withWeapons(robot: RobotBuild, weapons: Partial<Record<WeaponSlot, WeaponId>>, level = 1): RobotBuild {
  return { ...robot, weapons: Object.fromEntries(Object.entries(weapons).map(([slot, id]) => [slot, { id, level }])) }
}

export function withPilotLevel(robot: RobotBuild, level: number): RobotBuild {
  return { ...robot, levels: everySlot(level) }
}

/** Peças misturadas, sem bônus de set. Ordem: cabeça, tronco, braço direito, braço esquerdo, pernas. */
export function build(...names: [PilotName, PilotName, PilotName, PilotName, PilotName]): RobotBuild {
  const [cabeca, tronco, bracoDireito, bracoEsquerdo, pernas] = names
  return {
    name: names.join('-'),
    levels: everySlot(1),
    weapons: { bracoDireito: { id: 'espada', level: 1 }, bracoEsquerdo: { id: 'metralhadora', level: 1 }, cabeca: { id: 'moinho', level: 1 }, pernas: { id: 'rampa', level: 1 } },
    parts: {
      cabeca: { set: 'guardiao', level: 1 },
      tronco: { set: 'perfurador', level: 1 },
      bracoDireito: { set: 'farol', level: 1 },
      bracoEsquerdo: { set: 'curinga', level: 1 },
      pernas: { set: 'relampago', level: 1 },
    },
    pilots: {
      cabeca: ID[cabeca],
      tronco: ID[tronco],
      bracoDireito: ID[bracoDireito],
      bracoEsquerdo: ID[bracoEsquerdo],
      pernas: ID[pernas],
    },
  }
}
