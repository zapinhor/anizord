import type { GameText } from '@/data/text'

export const POST = {
  title: { pt: 'Postos', en: 'Outposts' },
  intro: {
    pt: 'Cada piloto no posto junta pontos por ciclo, sem parar de render moedas. No poder pedido, junta metade a mais.',
    en: 'Each pilot at an outpost earns points every cycle and still earns coins. With the right power, they earn half more.',
  },
  busyNote: { pt: 'Quem está num posto não luta, não troca e não funde.', en: 'Pilots at an outpost cannot fight, trade or fuse.' },
  busy: { pt: 'No posto', en: 'At outpost' },
  rate: { pt: '+{count} por ciclo', en: '+{count} per cycle' },
  points: { pt: '{count} de {goal} pontos', en: '{count} of {goal} points' },
  prize: { pt: 'Barra cheia: {name}', en: 'Full bar: {name}' },
  claim: { pt: 'Pegar prêmio ({count})', en: 'Take prize ({count})' },
  claimedPack: { pt: 'Chegou na Loja: {count}× {name}. É só abrir.', en: 'Sent to the Shop: {count}× {name}. Ready to open.' },
  claimedJoker: { pt: 'Chegou na sua coleção: {count}× {name}.', en: 'Added to your collection: {count}× {name}.' },
  filling: { pt: 'Faltam {count} pontos', en: '{count} points to go' },
  slot: { pt: 'Lugar {number}: {power}', en: 'Spot {number}: {power}' },
  put: { pt: 'Colocar piloto', en: 'Place pilot' },
  leave: { pt: 'Tirar daqui', en: 'Remove' },
  best: { pt: 'Rende mais aqui', en: 'Earns more here' },
  none: { pt: 'Nenhum piloto livre. Quem está no robô ou em bico não pode vir.', en: 'No free pilot. Those on the mecha or at work cannot come.' },
  waiting: { pt: 'Prêmios prontos nos postos: {count}', en: 'Outpost prizes ready: {count}' },
  shop: { pt: 'Ir para a Loja', en: 'Go to the Shop' },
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
