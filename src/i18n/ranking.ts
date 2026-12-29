import type { GameText } from '@/data/text'

export const RANKING = {
  players: { pt: 'Troféus', en: 'Trophies' },
  news: { pt: 'Novidades', en: 'News' },
  yourPlace: { pt: 'Você está em {position}º lugar, com {count} troféus.', en: 'You are number {position}, with {count} trophies.' },
  howTo: { pt: 'Só as lutas de ranking mexem nos troféus.', en: 'Only ranked fights change your trophies.' },
  record: { pt: '{wins} vitórias, {losses} derrotas', en: '{wins} wins, {losses} losses' },
  you: { pt: 'Você', en: 'You' },
  trade: { pt: 'Propor troca', en: 'Offer trade' },
  near: { pt: 'Perto de você', en: 'Near you' },
  top: { pt: 'Os 50 primeiros', en: 'Top 50' },
  overtake: { pt: 'Faltam {count} troféus para passar {name}.', en: '{count} trophies to pass {name}.' },
  empty: { pt: 'Nada por aqui ainda.', en: 'Nothing here yet.' },
  now: { pt: 'agora', en: 'now' },
  minutes: { pt: 'há {count} min', en: '{count} min ago' },
  hours: { pt: 'há {count} h', en: '{count} h ago' },
  days: { pt: 'há {count} d', en: '{count} d ago' },
} as const satisfies Record<string, GameText>

/** Frases do mural. Cada tipo é gravado pelo banco em game.feed. */
export const NEWS = {
  pacote: { pt: '{player} abriu {item}', en: '{player} opened {item}' },
  lendario: { pt: '{player} tirou {item}, lendário', en: '{player} drew {item}, a legendary' },
  fusao: { pt: '{player} fundiu {item} até o nível {level}', en: '{player} fused {item} up to level {level}' },
  especial: { pt: '{player} fez a especial {item}', en: '{player} made the {item} special' },
  leilao: { pt: '{player} levou {item} no leilão por {price} moedas', en: '{player} won {item} at auction for {price} coins' },
  roleta: { pt: '{player} tirou {item} na roleta', en: '{player} landed {item} on the wheel' },
  campeonato: { pt: '{player} venceu a {item} no campeonato', en: '{player} beat the {item} in the championship' },
  prestigio: { pt: '{player} venceu a campanha inteira e chegou ao prestígio {level}', en: '{player} beat the whole campaign and reached prestige {level}' },
  comite: { pt: 'O comitê aprovou {item}, sugestão de {player}', en: 'The committee approved {item}, suggested by {player}' },
  troca: { pt: '{player} trocou itens com {other}', en: '{player} traded items with {other}' },
} as const satisfies Record<string, GameText>
