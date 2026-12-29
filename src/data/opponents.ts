import type { SetId } from './sets'
import type { SlotId } from './slots'
import type { GameText } from './text'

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
    pilots: bySlot([246, 13767, 305, 13, 2707]),
    pilotLevel: 1,
    sets: bySlot(['guardiao', 'curinga', 'farol', 'socorro', 'perfurador']),
    partLevel: 1,
  },
  {
    stage: 2,
    name: { pt: 'Tio do Guincho', en: 'Uncle Towtruck' },
    taunt: { pt: 'Já vou deixar o reboque ligado.', en: 'I will leave the tow truck running.' },
    trophies: 880,
    pilots: bySlot([913, 2007, 130050, 13, 13767]),
    pilotLevel: 1,
    sets: bySlot(['farol', 'guardiao', 'perfurador', 'guardiao', 'relampago']),
    partLevel: 1,
  },
  {
    stage: 3,
    name: { pt: 'Liquidificador do Caos', en: 'Blender of Chaos' },
    taunt: { pt: 'Entrou inteiro, sai vitamina.', en: 'You go in whole, you come out a smoothie.' },
    trophies: 940,
    pilots: bySlot([71121, 129130, 2707, 13767, 246]),
    pilotLevel: 1,
    sets: bySlot(['curinga', 'curinga', 'curinga', 'perfurador', 'relampago']),
    partLevel: 1,
  },
  {
    stage: 4,
    name: { pt: 'Senhor Boleto', en: 'Mister Overdue' },
    taunt: { pt: 'Eu sempre volto no mês que vem.', en: 'I always come back next month.' },
    trophies: 1000,
    pilots: bySlot([2007, 133704, 126635, 133700, 305]),
    pilotLevel: 1,
    sets: bySlot(full('espectro')),
    partLevel: 1,
  },
  {
    stage: 5,
    name: { pt: 'Estagiário 3000', en: 'Intern 3000' },
    taunt: { pt: 'Ninguém me explicou esse botão vermelho.', en: 'Nobody told me what this red button does.' },
    trophies: 1060,
    pilots: bySlot([85, 130050, 305, 13, 129131]),
    pilotLevel: 2,
    sets: bySlot(full('relampago')),
    partLevel: 2,
  },
  {
    stage: 6,
    name: { pt: 'Dona Explosão', en: 'Madam Kaboom' },
    taunt: { pt: 'O barulho é só o começo, meu bem.', en: 'The noise is only the start, dear.' },
    trophies: 1120,
    pilots: bySlot([126071, 127212, 61, 126635, 127518]),
    pilotLevel: 2,
    sets: bySlot(full('campanario')),
    partLevel: 2,
  },
  {
    stage: 7,
    name: { pt: 'Wi-Fi do Vizinho', en: "Neighbour's Wi-Fi" },
    taunt: { pt: 'Você está fora da área de cobertura.', en: 'You are out of coverage.' },
    trophies: 1190,
    pilots: bySlot([85, 14, 246, 17, 2007]),
    pilotLevel: 2,
    sets: bySlot(full('farol')),
    partLevel: 3,
  },
  {
    stage: 8,
    name: { pt: 'Lag Supremo', en: 'Supreme Lag' },
    taunt: { pt: 'Eu já te acertei, só não carregou ainda.', en: 'I already hit you, it just has not loaded yet.' },
    trophies: 1270,
    pilots: bySlot([46494, 133704, 62, 40882, 130050]),
    pilotLevel: 2,
    sets: bySlot(full('guardiao')),
    partLevel: 3,
  },
  {
    stage: 9,
    name: { pt: 'Despertador das Cinco', en: '5 AM Alarm' },
    taunt: { pt: 'Não existe botão soneca.', en: 'There is no snooze button.' },
    trophies: 1360,
    pilots: bySlot([62, 40881, 127212, 126635, 45627]),
    pilotLevel: 3,
    sets: bySlot(full('perfurador')),
    partLevel: 3,
  },
  {
    stage: 10,
    name: { pt: 'Segunda-Feira', en: 'Monday' },
    taunt: { pt: 'Ninguém nunca me venceu. Só me adiaram.', en: 'Nobody has ever beaten me. They only postponed me.' },
    trophies: 1460,
    pilots: bySlot([127691, 40882, 62, 129130, 45627]),
    pilotLevel: 3,
    sets: bySlot(full('curinga')),
    partLevel: 4,
  },
]
