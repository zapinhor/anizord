import type { GameText } from '@/data/text'

export const KIT_TEXT = {
  intro: {
    pt: 'Cada kit deixa uma carta {step}% melhor para sempre, até {max}%. O limite é o mesmo dos palpites.',
    en: 'Each kit makes a card {step}% better forever, up to {max}%. Predictions share the same limit.',
  },
  sources: {
    pt: 'Kits vêm da primeira vitória em cada fase da campanha, dos prêmios do campeonato e daqui, por moedas do jogo.',
    en: 'Kits come from your first win on each campaign stage, from championship prizes and from here, for game coins.',
  },
  left: { pt: 'Kits que ainda dá para comprar hoje: {count} de {total}', en: 'Kits you can still buy today: {count} of {total}' },
  have: { pt: 'Você tem {count}', en: 'You have {count}' },
  choose: { pt: 'Usar este', en: 'Use this one' },
  chosen: { pt: 'Escolhido', en: 'Selected' },
  buy: { pt: 'Comprar', en: 'Buy' },
  which: { pt: 'Em qual carta?', en: 'On which card?' },
  none: { pt: 'Nenhuma carta para melhorar com este kit.', en: 'No card to improve with this kit.' },
  useOne: { pt: 'Usar 1 kit', en: 'Use 1 kit' },
  useMany: { pt: 'Usar {count} kits', en: 'Use {count} kits' },
  empty: { pt: 'Você não tem kits deste tipo.', en: 'You have no kits of this type.' },
  done: { pt: '{name}: agora com +{tune}%', en: '{name}: now at +{tune}%' },
  won: { pt: 'Você ganhou: {name}', en: 'You got: {name}' },
  use: { pt: 'Usar kits', en: 'Use kits' },
  upgrade: { pt: 'Melhoria dos kits', en: 'Kit upgrade' },
  waiting: { pt: 'Kits guardados: {count}', en: 'Kits in stock: {count}' },
} as const satisfies Record<string, GameText>

export const PRESTIGE = {
  level: { pt: 'Prestígio {level}', en: 'Prestige {level}' },
  intro: {
    pt: 'Venceu a campanha inteira? Recomece da fase 1 contra rivais mais fortes e ganhe {points} pontos de melhoria permanente.',
    en: 'Beat the whole campaign? Start over from stage 1 against stronger rivals and earn {points} points for permanent upgrades.',
  },
  keeps: {
    pt: 'Só a campanha recomeça. Cartas, moedas, troféus, campeonato e robô ficam como estão.',
    en: 'Only the campaign starts over. Cards, coins, trophies, championship and mecha stay as they are.',
  },
  progress: { pt: 'Campanha: {count} de {total} fases', en: 'Campaign: {count} of {total} stages' },
  rivals: { pt: 'Rivais da campanha: +{percent}%', en: 'Campaign rivals: +{percent}%' },
  rivalsNext: { pt: 'Depois de recomeçar: +{percent}%', en: 'After starting over: +{percent}%' },
  start: { pt: 'Recomeçar a campanha', en: 'Restart the campaign' },
  sure: { pt: 'Toque de novo para recomeçar', en: 'Tap again to restart' },
  missing: { pt: 'Vença todas as fases para recomeçar.', en: 'Beat every stage to start over.' },
  top: { pt: 'Você chegou ao último prestígio.', en: 'You reached the last prestige.' },
  campaign: { pt: 'Ir para a campanha', en: 'Go to the campaign' },
  tree: { pt: 'Melhorias permanentes', en: 'Permanent upgrades' },
  points: { pt: 'Pontos livres: {count}', en: 'Free points: {count}' },
  noPoints: { pt: 'Cada prestígio dá {points} pontos.', en: 'Each prestige gives {points} points.' },
  now: { pt: 'Agora: +{percent}%', en: 'Now: +{percent}%' },
  each: { pt: '+{percent}% por nível', en: '+{percent}% per level' },
  add: { pt: 'Melhorar', en: 'Upgrade' },
  full: { pt: 'No máximo', en: 'Maxed out' },
  reset: { pt: 'Redistribuir os pontos', en: 'Reassign the points' },
  resetSure: { pt: 'Toque de novo para confirmar', en: 'Tap again to confirm' },
  reached: { pt: 'Você chegou ao prestígio {level}! Os pontos já estão livres.', en: 'You reached prestige {level}! Your points are ready to spend.' },
  waiting: { pt: 'Pontos de prestígio livres: {count}', en: 'Free prestige points: {count}' },
} as const satisfies Record<string, GameText>
