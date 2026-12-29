import type { GameText } from '@/data/text'

export const POST = {
  intro: {
    pt: 'Pilotos num posto juntam pontos a cada ciclo e continuam rendendo moedas. O nível do posto é o da carta mais fraca de lá: a cada nível, a barra dobra e o prêmio cresce.',
    en: 'Pilots at an outpost earn points every cycle and still make coins. The outpost has the level of its weakest card: each level doubles the bar and grows the prize.',
  },
  busyNote: { pt: 'Quem está num posto não luta, não troca e não funde.', en: 'Pilots at an outpost cannot fight, trade or fuse.' },
  busy: { pt: 'No posto', en: 'At outpost' },
  choose: { pt: 'Escolha o posto', en: 'Pick the outpost' },
  level: { pt: 'Nível {level}', en: 'Level {level}' },
  rate: { pt: '+{count} por ciclo', en: '+{count} per cycle' },
  points: { pt: '{count} de {goal} pontos', en: '{count} of {goal} points' },
  readyIn: { pt: 'Fica pronto em {time}', en: 'Ready in {time}' },
  idle: { pt: 'Parado: ninguém no posto', en: 'Idle: no one at the outpost' },
  full: { pt: 'Barra cheia!', en: 'Bar full!' },
  ends: { pt: 'Evento: fecha em {time}', en: 'Event: closes in {time}' },
  prizes: { pt: 'Prêmio por nível: {name}', en: 'Prize per level: {name}' },
  sure: { pt: '{count}', en: '{count}' },
  maybe: { pt: '{count} e {chance}% de mais 1', en: '{count} and {chance}% for 1 more' },
  foil: { pt: 'Piloto brilhante', en: 'Foil pilot' },
  claim: { pt: 'Receber prêmio', en: 'Claim prize' },
  waitClaim: { pt: 'O prêmio sai quando a barra encher', en: 'The prize comes when the bar is full' },
  slot: { pt: 'Lugar {number}: {power}', en: 'Spot {number}: {power}' },
  anyPower: { pt: 'Qualquer poder', en: 'Any power' },
  put: { pt: 'Colocar piloto', en: 'Place pilot' },
  swap: { pt: 'Trocar', en: 'Swap' },
  swapName: { pt: 'Trocar {name}', en: 'Swap {name}' },
  leave: { pt: 'Tirar', en: 'Remove' },
  leaveName: { pt: 'Tirar {name}', en: 'Remove {name}' },
  best: { pt: 'Poder certo', en: 'Right power' },
  pickNote: { pt: 'O número é o que a carta junta por ciclo neste lugar. Riscado: o que ela juntaria se os outros tivessem o nível dela.', en: 'The number is what the card earns per cycle in this spot. Crossed out: what it would earn if the others had its level.' },
  lowers: { pt: 'Posto cai para o nível {level}', en: 'Outpost drops to level {level}' },
  raises: { pt: 'Posto sobe para o nível {level}', en: 'Outpost rises to level {level}' },
  resting: { pt: 'Descansa {time}', en: 'Resting {time}' },
  none: { pt: 'Nenhum piloto livre com esses filtros. Quem está no robô, em bico ou em leilão não pode vir.', en: 'No free pilot with these filters. Those on the mecha, at work or in auction cannot come.' },
  waiting: { pt: 'Postos com prêmio pronto: {count}', en: 'Outposts with a prize ready: {count}' },
  doneTitle: { pt: 'Posto completo!', en: 'Outpost complete!' },
  doneNote: { pt: '{name}, nível {level}. A equipe descansa {hours} horas antes do próximo posto.', en: '{name}, level {level}. The crew rests {hours} hours before the next outpost.' },
  got: { pt: 'Você ganhou: {count}× {name}', en: 'You got: {count}× {name}' },
  shop: { pt: 'Abrir na loja', en: 'Open in the shop' },
} as const satisfies Record<string, GameText>

export const BAZAAR = {
  title: { pt: 'Sucataria', en: 'Scrapyard' },
  owner: { pt: 'Zé Rebimboca', en: 'Rusty Joe' },
  next: { pt: 'Carga nova em {time}', en: 'New load in {time}' },
  arrived: { pt: 'Ver carga nova', en: 'See the new load' },
  note: { pt: 'Quatro ofertas por ciclo, só para você. Cada uma vende uma vez.', en: 'Four offers per cycle, just for you. Each sells once.' },
  buy: { pt: 'Comprar por {count}', en: 'Buy for {count}' },
  buySure: { pt: 'Pagar {count}?', en: 'Pay {count}?' },
  buying: { pt: 'Embrulhando…', en: 'Wrapping…' },
  sold: { pt: 'Vendido', en: 'Sold' },
  poor: { pt: 'Faltam {count}', en: '{count} short' },
} as const satisfies Record<string, GameText>

/** Falas do dono da sucataria. Uma de cada lista por ciclo. */
export const MERCHANT = {
  hello: [
    { pt: 'Caiu de um caminhão. O caminhão era meu.', en: 'It fell off a truck. My truck.' },
    { pt: 'Tudo revisado! Por mim. De olho fechado.', en: 'All inspected! By me. With my eyes closed.' },
    { pt: 'Garantia até a porta. A porta é logo ali.', en: 'Warranty until the door. The door is right there.' },
  ],
  bought: [
    { pt: 'Ótima escolha! Não aceito devolução.', en: 'Great choice! No returns.' },
    { pt: 'Leva, antes que o dono apareça. Brincadeira. Eu acho.', en: 'Take it before the owner shows up. Kidding. I think.' },
    { pt: 'Vai deixar saudade. Mentira, ocupava espaço.', en: 'I will miss it. Not really, it took up space.' },
  ],
  poor: [
    { pt: 'Fiado só amanhã. Amanhã eu digo a mesma coisa.', en: 'Credit starts tomorrow. Tomorrow I say the same.' },
    { pt: 'Parafuso não é moeda. Já me tentaram essa.', en: 'Screws are not coins. People have tried.' },
    { pt: 'Volta com moedas que eu finjo que não vi.', en: 'Come back with coins and I will pretend this never happened.' },
  ],
  soldout: [
    { pt: 'Limpou a loja! Vou até tirar um cochilo.', en: 'You cleaned me out! Nap time.' },
    { pt: 'Só sobrou eu. E eu não estou à venda.', en: 'Only I am left. And I am not for sale.' },
    { pt: 'Acabou tudo. Até o café.', en: 'Everything is gone. Even the coffee.' },
  ],
} as const satisfies Record<string, readonly GameText[]>
