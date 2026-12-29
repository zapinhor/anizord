import type { SetId } from './sets'
import type { SlotId } from './slots'
import type { GameText } from './text'
import type { WeaponId, WeaponSlot } from './weapons'

export interface Opponent {
  readonly stage: number
  readonly name: GameText
  readonly taunt: GameText
  /** Troféus usados quando ele entra no ranking por falta de jogadores. */
  readonly trophies: number
  /** Ids do AniList. */
  readonly pilots: Readonly<Record<SlotId, number>>
  readonly pilotLevel: number
  readonly sets: Readonly<Record<SlotId, SetId>>
  readonly partLevel: number
  readonly weapons: Partial<Readonly<Record<WeaponSlot, WeaponId>>>
  readonly weaponLevel: number
}

type Five<T> = readonly [T, T, T, T, T]

const bySlot = <T>([cabeca, tronco, bracoDireito, bracoEsquerdo, pernas]: Five<T>): Record<SlotId, T> => ({
  cabeca,
  tronco,
  bracoDireito,
  bracoEsquerdo,
  pernas,
})
const full = (set: SetId): Five<SetId> => [set, set, set, set, set]

/** Os dez oponentes da campanha. Ordem: cabeça, tronco, braço direito, braço esquerdo, pernas. */
export const OPPONENTS: readonly Opponent[] = [
  {
    stage: 1,
    name: { pt: 'Geladeira Valente', en: 'Brave Fridge' },
    taunt: { pt: 'Fecha a porta depois de apanhar, faz favor.', en: 'Close the door after you lose, please.' },
    trophies: 820,
    pilots: bySlot([18044, 5500, 14739, 7805, 14764]),
    pilotLevel: 1,
    sets: bySlot(['guardiao', 'curinga', 'farol', 'socorro', 'perfurador']),
    partLevel: 1,
    weapons: { bracoDireito: 'metralhadora' },
    weaponLevel: 1,
  },
  {
    stage: 2,
    name: { pt: 'Tio do Guincho', en: 'Uncle Towtruck' },
    taunt: { pt: 'Já vou deixar o reboque ligado.', en: 'I will leave the tow truck running.' },
    trophies: 880,
    pilots: bySlot([14764, 5501, 2159, 81141, 5627]),
    pilotLevel: 1,
    sets: bySlot(['farol', 'guardiao', 'perfurador', 'guardiao', 'relampago']),
    partLevel: 1,
    weapons: { bracoDireito: 'marreta', pernas: 'rampa' },
    weaponLevel: 1,
  },
  {
    stage: 3,
    name: { pt: 'Liquidificador do Caos', en: 'Blender of Chaos' },
    taunt: { pt: 'Entrou inteiro, sai vitamina.', en: 'You go in whole, you come out a smoothie.' },
    trophies: 940,
    pilots: bySlot([5407, 88907, 136071, 3195, 306]),
    pilotLevel: 1,
    sets: bySlot(['curinga', 'curinga', 'curinga', 'perfurador', 'relampago']),
    partLevel: 1,
    weapons: { bracoDireito: 'mangual', bracoEsquerdo: 'machado' },
    weaponLevel: 1,
  },
  {
    stage: 4,
    name: { pt: 'Senhor Boleto', en: 'Mister Overdue' },
    taunt: { pt: 'Eu sempre volto no mês que vem.', en: 'I always come back next month.' },
    trophies: 1000,
    pilots: bySlot([136070, 129132, 89226, 89898, 7805]),
    pilotLevel: 1,
    sets: bySlot(full('espectro')),
    partLevel: 1,
    weapons: { bracoDireito: 'lancaChamas', cabeca: 'fumaca', pernas: 'mina' },
    weaponLevel: 1,
  },
  {
    stage: 5,
    name: { pt: 'Estagiário 3000', en: 'Intern 3000' },
    taunt: { pt: 'Ninguém me explicou esse botão vermelho.', en: 'Nobody told me what this red button does.' },
    trophies: 1060,
    pilots: bySlot([2535, 5627, 4368, 1555, 89028]),
    pilotLevel: 2,
    sets: bySlot(full('relampago')),
    partLevel: 2,
    weapons: { bracoDireito: 'chicote', bracoEsquerdo: 'lanca', cabeca: 'torreta', pernas: 'turbina' },
    weaponLevel: 2,
  },
  {
    stage: 6,
    name: { pt: 'Dona Explosão', en: 'Madam Kaboom' },
    taunt: { pt: 'O barulho é só o começo, meu bem.', en: 'The noise is only the start, dear.' },
    trophies: 1120,
    pilots: bySlot([2367, 2423, 907, 6, 81931]),
    pilotLevel: 2,
    sets: bySlot(full('campanario')),
    partLevel: 2,
    weapons: { bracoDireito: 'lancaChamas', bracoEsquerdo: 'arpao', cabeca: 'sino' },
    weaponLevel: 2,
  },
  {
    stage: 7,
    name: { pt: 'Wi-Fi do Vizinho', en: "Neighbour's Wi-Fi" },
    taunt: { pt: 'Você está fora da área de cobertura.', en: 'You are out of coverage.' },
    trophies: 1190,
    pilots: bySlot([8945, 73979, 246, 2883, 6379]),
    pilotLevel: 2,
    sets: bySlot(full('farol')),
    partLevel: 3,
    weapons: { bracoDireito: 'canhaoLaser', bracoEsquerdo: 'metralhadora', cabeca: 'misseis', pernas: 'turbina' },
    weaponLevel: 3,
  },
  {
    stage: 8,
    name: { pt: 'Lag Supremo', en: 'Supreme Lag' },
    taunt: { pt: 'Eu já te acertei, só não carregou ainda.', en: 'I already hit you, it just has not loaded yet.' },
    trophies: 1270,
    pilots: bySlot([89225, 137975, 4003, 143335, 89277]),
    pilotLevel: 2,
    sets: bySlot(full('guardiao')),
    partLevel: 2,
    weapons: { bracoDireito: 'marreta', bracoEsquerdo: 'escudoEspinho', cabeca: 'torreta', pernas: 'ancora' },
    weaponLevel: 3,
  },
  {
    stage: 9,
    name: { pt: 'Despertador das Cinco', en: '5 AM Alarm' },
    taunt: { pt: 'Não existe botão soneca.', en: 'There is no snooze button.' },
    trophies: 1360,
    pilots: bySlot([28, 17, 62, 913, 12359]),
    pilotLevel: 3,
    sets: bySlot(full('perfurador')),
    partLevel: 4,
    weapons: { bracoDireito: 'broca', bracoEsquerdo: 'punhoFoguete', cabeca: 'misseis', pernas: 'rampa' },
    weaponLevel: 3,
  },
  {
    stage: 10,
    name: { pt: 'Segunda-Feira', en: 'Monday' },
    taunt: { pt: 'Ninguém nunca me venceu. Só me adiaram.', en: 'Nobody has ever beaten me. They only postponed me.' },
    trophies: 1460,
    pilots: bySlot([127691, 218641, 88892, 40, 133704]),
    pilotLevel: 3,
    sets: bySlot(full('curinga')),
    partLevel: 5,
    weapons: { bracoDireito: 'laminaPlasma', bracoEsquerdo: 'metralhadora', cabeca: 'satelite', pernas: 'rampa' },
    weaponLevel: 3,
  },
]
