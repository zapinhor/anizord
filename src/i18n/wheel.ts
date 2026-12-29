import type { GameText } from '@/data/text'

export const WHEEL_TEXT = {
  tab: { pt: 'Roleta', en: 'Wheel' },
  title: { pt: 'Roleta do Rebimboca', en: "Rusty Joe's wheel" },
  intro: { pt: 'Só aceita moedas do jogo. O resultado é sorteado no servidor, antes de a roda parar.', en: 'Game coins only. The result is drawn on the server before the wheel stops.' },
  spin: { pt: 'Girar', en: 'Spin' },
  spinning: { pt: 'Girando…', en: 'Spinning…' },
  hurry: { pt: 'Parar agora', en: 'Stop now' },
  odds: { pt: 'Chances', en: 'Odds' },
  oddsNote: { pt: 'As fatias têm o mesmo tamanho no desenho. A chance de verdade é esta:', en: 'All slices look the same size. These are the real odds:' },
  won: { pt: 'Saiu: {name}', en: 'You got: {name}' },
  stored: { pt: 'Guardado em "Para abrir".', en: 'Stored in "Ready to open".' },
  kept: { pt: 'Já está na sua coleção.', en: 'Already in your collection.' },
  coins: { pt: '+{count} moedas', en: '+{count} coins' },
  nothing: { pt: 'Nada desta vez. O Rebimboca agradece a preferência.', en: 'Nothing this time. Joe thanks you for your business.' },
  pity: { pt: 'Coringa de especial garantido em até {count} pacotes', en: 'Special joker guaranteed within {count} packs' },
  pityNote: { pt: 'Conta todo pacote que você abre, de qualquer tipo. Se sair um antes, a conta recomeça.', en: 'Every pack you open counts, of any kind. If one drops earlier, the count restarts.' },
} as const satisfies Record<string, GameText>
