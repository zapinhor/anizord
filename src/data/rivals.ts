export interface Rivalry {
  readonly pair: readonly [number, number]
  /** Falas originais, escritas para o jogo. Nada tirado dos animes. */
  readonly lines: readonly string[]
}

/** Pares de rivais pelo id do AniList. */
export const RIVALRIES: readonly Rivalry[] = [
  {
    pair: [17, 13], // Naruto e Sasuke
    lines: ['Esse aí apertou meu botão de novo!', 'Não divido fio com ele!', 'Pede desculpa pro meu cotovelo!'],
  },
  {
    pair: [246, 913], // Goku e Vegeta
    lines: ['Quem mandou esse aí cuidar do joelho?', 'Eu piloto melhor de olho fechado!', 'Parou pra lanchar no meio da luta?!'],
  },
  {
    pair: [62, 305], // Zoro e Sanji
    lines: ['O inimigo é pro outro lado, gênio!', 'Tira a mão da minha alavanca!', 'Quem deixou ele com o mapa?'],
  },
  {
    pair: [14, 13], // Itachi e Sasuke
    lines: ['Reunião de família agora, não!', 'Ele nunca avisa quando vai girar!', 'Depois a gente conversa. Ou não.'],
  },
  {
    pair: [129131, 129130], // Zenitsu e Inosuke
    lines: ['Para de gritar no meu interfone!', 'Ele mordeu o volante!', 'Eu queria ter ficado em casa!'],
  },
]
