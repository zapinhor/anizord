import type { RobotBuild } from '@/game/robot'

/** Ids do AniList usados nos testes. */
export const ID = {
  itachi: 14, kakashi: 85, naruto: 17, sasuke: 13, shikamaru: 2007,
  luffy: 40, zoro: 62, robin: 61, sanji: 305, law: 13767,
  goku: 246, vegeta: 913, trunks: 2707, gohan: 2093, piccolo: 914,
  levi: 45627, eren: 40882, mikasa: 40881, armin: 46494,
  zenitsu: 129131, inosuke: 129130, giyuu: 130050, nezuko: 127518,
  gojou: 127691, yuuji: 127212, megumi: 126635, nanami: 133704,
} as const

type PilotName = keyof typeof ID

/** Ordem: cabeça, tronco, braço direito, braço esquerdo, pernas. */
export function build(...names: [PilotName, PilotName, PilotName, PilotName, PilotName]): RobotBuild {
  const [cabeca, tronco, bracoDireito, bracoEsquerdo, pernas] = names
  return {
    name: names.join('-'),
    pilots: {
      cabeca: ID[cabeca],
      tronco: ID[tronco],
      bracoDireito: ID[bracoDireito],
      bracoEsquerdo: ID[bracoEsquerdo],
      pernas: ID[pernas],
    },
  }
}
