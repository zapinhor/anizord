import type { GameText } from '@/data/text'

export const ALBUM = {
  bonus: { pt: 'Bônus: +{count} moedas por ciclo', en: 'Bonus: +{count} coins per cycle' },
  promise: { pt: 'Complete para ganhar +{count} moedas por ciclo.', en: 'Complete it to earn +{count} coins per cycle.' },
  grow: { pt: 'O bônus é multiplicado pelo menor nível entre as cinco.', en: 'The bonus is multiplied by the lowest level among the five.' },
  nenhuma: { pt: 'Sem medalha', en: 'No medal' },
  bronze: { pt: 'Bronze', en: 'Bronze' },
  prata: { pt: 'Prata', en: 'Silver' },
  ouro: { pt: 'Ouro', en: 'Gold' },
  diamante: { pt: 'Diamante', en: 'Diamond' },
} as const satisfies Record<string, GameText>

export const CARD = {
  community: { pt: 'Na comunidade', en: 'In the community' },
  counts: { pt: 'No jogo: {have}. Desejos: {want}', en: 'In the game: {have}. Wishes: {want}' },
  wishRule: { pt: 'Contam os desejos de quem jogou nos últimos 3 dias.', en: 'Counts wishes from players active in the last 3 days.' },
  owners: { pt: 'Têm para trocar', en: 'Have it to trade' },
  wishers: { pt: 'Querem', en: 'Want it' },
  nobody: { pt: 'Ninguém agora.', en: 'No one right now.' },
  ownerLevel: { pt: '{name}, nível {level}', en: '{name}, level {level}' },
  wish: { pt: 'Quero este', en: 'I want this' },
  unwish: { pt: 'Tirar dos desejos', en: 'Remove from wishes' },
  lock: { pt: 'Travar', en: 'Lock' },
  unlock: { pt: 'Destravar', en: 'Unlock' },
  locked: { pt: 'Travado', en: 'Locked' },
  lockNote: { pt: 'Travado, ninguém pode pedir em troca e ele não entra em fusão. Você ainda pode oferecer.', en: 'When locked, no one can ask for it in a trade and it cannot be fused. You can still offer it.' },
  notOwned: { pt: 'Você ainda não tem', en: 'You do not have it yet' },
} as const satisfies Record<string, GameText>

export const BOX = {
  title: { pt: 'Caixa do ciclo', en: 'Cycle box' },
  text: { pt: 'Grátis: {cards} cartas ou mais, entre pilotos e peças. Chega uma por ciclo, e cabem {count}.', en: 'Free: {cards} cards or more, pilots and parts. One arrives per cycle, up to {count}.' },
  open: { pt: 'Abrir caixa ({count})', en: 'Open box ({count})' },
  empty: { pt: 'Nenhuma caixa agora', en: 'No boxes right now' },
} as const satisfies Record<string, GameText>

export const GIGS = {
  title: { pt: 'Bicos', en: 'Odd jobs' },
  intro: { pt: 'Pilotos parados podem trabalhar. Enquanto isso, eles não lutam, não trocam e não fundem.', en: 'Idle pilots can work. Meanwhile they cannot fight, trade or fuse.' },
  limit: { pt: 'Até {count} bicos ao mesmo tempo.', en: 'Up to {count} jobs at the same time.' },
  running: { pt: 'Em andamento', en: 'In progress' },
  board: { pt: 'Vagas abertas', en: 'Open jobs' },
  cycles: { pt: 'Ciclos: {count} (até {time})', en: 'Cycles: {count} (up to {time})' },
  anyone: { pt: 'Qualquer poder', en: 'Any power' },
  pays: { pt: 'Paga {count} moedas', en: 'Pays {count} coins' },
  prizePilot: { pt: 'Traz um piloto', en: 'Brings a pilot' },
  prizePart: { pt: 'Traz uma peça', en: 'Brings a part' },
  levelNote: { pt: 'As moedas sobem com o nível do piloto mais fraco.', en: 'Coins go up with the level of the weakest pilot.' },
  choose: { pt: 'Escolher pilotos', en: 'Pick pilots' },
  slot: { pt: 'Vaga {number}: {power}', en: 'Seat {number}: {power}' },
  empty: { pt: 'Vazia', en: 'Empty' },
  noCrew: { pt: 'Nenhum piloto livre com este poder. Quem está no robô não pode sair para trabalhar.', en: 'No free pilot with this power. Pilots on the mecha cannot leave for work.' },
  start: { pt: 'Mandar trabalhar', en: 'Send to work' },
  started: { pt: 'Equipe a caminho.', en: 'The crew is on the way.' },
  endsIn: { pt: 'Volta em {time}', en: 'Back in {time}' },
  ready: { pt: 'Serviço feito', en: 'Job done' },
  collect: { pt: 'Receber', en: 'Collect' },
  paid: { pt: 'Você recebeu {count} moedas.', en: 'You received {count} coins.' },
  callBack: { pt: 'Chamar de volta', en: 'Call back' },
  callSure: { pt: 'Voltar sem pagamento?', en: 'Return without pay?' },
  waiting: { pt: 'Bicos prontos para receber: {count}', en: 'Jobs ready to collect: {count}' },
  busy: { pt: 'No bico', en: 'At work' },
} as const satisfies Record<string, GameText>
