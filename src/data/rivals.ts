import type { GameText } from './text'

export interface Rivalry {
  readonly pair: readonly [number, number]
  /** Falas originais, escritas para o jogo. Nada tirado dos animes. */
  readonly lines: readonly GameText[]
}

/** Pares de rivais pelo id do AniList. */
export const RIVALRIES: readonly Rivalry[] = [
  {
    pair: [17, 13], // Naruto e Sasuke
    lines: [
      { pt: 'Esse aí apertou meu botão de novo!', en: 'That one pushed my button again!' },
      { pt: 'Não divido fio com ele!', en: "I'm not sharing a wire with him!" },
      { pt: 'Pede desculpa pro meu cotovelo!', en: 'Say sorry to my elbow!' },
    ],
  },
  {
    pair: [246, 913], // Goku e Vegeta
    lines: [
      { pt: 'Quem mandou esse aí cuidar do joelho?', en: 'Who put that one in charge of the knee?' },
      { pt: 'Eu piloto melhor de olho fechado!', en: 'I drive better with my eyes shut!' },
      { pt: 'Parou pra lanchar no meio da luta?!', en: 'You stopped for a snack mid-fight?!' },
    ],
  },
  {
    pair: [62, 305], // Zoro e Sanji
    lines: [
      { pt: 'O inimigo é pro outro lado, gênio!', en: 'The enemy is the other way, genius!' },
      { pt: 'Tira a mão da minha alavanca!', en: 'Hands off my lever!' },
      { pt: 'Quem deixou ele com o mapa?', en: 'Who gave him the map?' },
    ],
  },
  {
    pair: [14, 13], // Itachi e Sasuke
    lines: [
      { pt: 'Reunião de família agora, não!', en: 'Not a family meeting now!' },
      { pt: 'Ele nunca avisa quando vai girar!', en: 'He never says when he is about to spin!' },
      { pt: 'Depois a gente conversa. Ou não.', en: 'We will talk later. Or not.' },
    ],
  },
  {
    pair: [129131, 129130], // Zenitsu e Inosuke
    lines: [
      { pt: 'Para de gritar no meu interfone!', en: 'Stop yelling into my intercom!' },
      { pt: 'Ele mordeu o volante!', en: 'He bit the steering wheel!' },
      { pt: 'Eu queria ter ficado em casa!', en: 'I should have stayed home!' },
    ],
  },
]
