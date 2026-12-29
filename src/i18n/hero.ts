import type { GameText } from '@/data/text'

/** Vitrine do início. */
export const HERO = {
  label: { pt: 'Destaques', en: 'Highlights' },
  previous: { pt: 'Destaque anterior', en: 'Previous highlight' },
  next: { pt: 'Próximo destaque', en: 'Next highlight' },
  pause: { pt: 'Parar de trocar sozinho', en: 'Stop changing on its own' },
  resume: { pt: 'Trocar sozinho', en: 'Change on its own' },
  eventText: { pt: 'Quatro lugares, qualquer poder vale. Encha a barra e leve um piloto brilhante.', en: 'Four spots, any power counts. Fill the bar and take a foil pilot.' },
  eventEnds: { pt: 'Fecha em {time}', en: 'Closes in {time}' },
  eventGo: { pt: 'Mandar pilotos', en: 'Send pilots' },
  wheelTitle: { pt: 'Roleta do Rebimboca', en: "Rusty Joe's wheel" },
  wheelText: { pt: '{price} moedas a volta. Pode sair universo, piloto brilhante ou o coringa mais raro do jogo.', en: '{price} coins a spin. It may land on a universe, a foil pilot or the rarest joker in the game.' },
  wheelGo: { pt: 'Ir para a roleta', en: 'Go to the wheel' },
  committeeTitle: { pt: 'Quem entra na próxima?', en: 'Who joins next?' },
  committeeText: { pt: 'Sugira um personagem e vote nos dos outros. Cada voto paga {coins} moedas.', en: 'Suggest a character and vote on the others. Each vote pays {coins} coins.' },
  committeeGo: { pt: 'Votar', en: 'Vote' },
} as const satisfies Record<string, GameText>
