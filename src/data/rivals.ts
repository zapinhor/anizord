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
  {
    pair: [88892, 89028], // Bakugou e Midoriya
    lines: [
      { pt: 'Eu não pedi ajuda com esse parafuso!', en: "I didn't ask for help with that bolt!" },
      { pt: 'Para de anotar e puxa a alavanca!', en: 'Stop taking notes and pull the lever!' },
      { pt: 'Quem gritou no painel de controle?!', en: 'Who screamed at the control panel?!' },
    ],
  },
  {
    pair: [4003, 4004], // Joutarou e Dio
    lines: [
      { pt: 'Esse cockpit é pequeno demais para nós dois.', en: 'This cockpit is too small for both of us.' },
      { pt: 'Ele parou o robô só para posar!', en: 'He stopped the mecha just to pose!' },
      { pt: 'Você colocou isto aqui agora ou já estava?', en: 'Did you put this here now or was it here before?' },
    ],
  },
  {
    pair: [2882, 6379], // Sonic e Shadow
    lines: [
      { pt: 'Freio? Que freio?', en: 'Brakes? What brakes?' },
      { pt: 'Eu estava na frente até a curva!', en: 'I was ahead until the turn!' },
      { pt: 'Ele pintou minha perna de preto!', en: 'He painted my leg black!' },
    ],
  },
  {
    pair: [2880, 12359], // Dante e Vergil
    lines: [
      { pt: 'Mamãe disse para dividir o robô!', en: 'Mum said to share the mecha!' },
      { pt: 'Você comeu pizza em cima do painel?', en: 'Did you eat pizza on the console?' },
      { pt: 'Um de nós dois sobra neste robô.', en: 'One of us is extra in this mecha.' },
    ],
  },
  {
    pair: [30, 31], // Gon e Hisoka
    lines: [
      { pt: 'Por que ele está sorrindo para mim?', en: 'Why is he smiling at me?' },
      { pt: 'Tem carta de baralho no meu motor!', en: 'There are playing cards in my engine!' },
      { pt: 'Troca de lugar comigo, por favor!', en: 'Swap seats with me, please!' },
    ],
  },
  {
    pair: [5, 1086], // Ichigo e Aizen
    lines: [
      { pt: 'Ele diz que planejou até esta pane!', en: 'He says he planned this breakdown too!' },
      { pt: 'Sai da cadeira do capitão!', en: "Get out of the captain's chair!" },
      { pt: 'Esse chá não vai no painel!', en: 'That tea does not go on the console!' },
    ],
  },
  {
    pair: [81929, 81931], // Tatsumaki e Fubuki
    lines: [
      { pt: 'Irmã, eu alcanço o pedal sozinha!', en: 'Sister, I can reach the pedal myself!' },
      { pt: 'Desce do teto e pilota direito!', en: 'Get off the ceiling and drive properly!' },
      { pt: 'Este braço é do meu grupo!', en: 'This arm belongs to my group!' },
    ],
  },
  {
    pair: [2030, 2367], // Usagi e Rei
    lines: [
      { pt: 'Quem dormiu em cima do botão?', en: 'Who fell asleep on the button?' },
      { pt: 'Tem migalha de doce na alavanca!', en: 'There are cake crumbs on the lever!' },
      { pt: 'Chora depois, vira para a esquerda!', en: 'Cry later, turn left!' },
    ],
  },
]
