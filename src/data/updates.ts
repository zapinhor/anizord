import type { GameText } from './text'

export interface Update {
  /** Dia em que entrou no ar. */
  readonly date: string
  readonly title: GameText
  readonly notes: readonly GameText[]
}

/** O que mudou no jogo, do mais novo ao mais velho. Escreva aqui a cada publicação. */
export const UPDATES: readonly Update[] = [
  {
    date: '2026-12-29',
    title: { pt: 'Prestígio e kits', en: 'Prestige and kits' },
    notes: [
      { pt: 'Kits de ataque, casco e energia melhoram uma arma, um tronco ou uma cabeça para sempre, até 10%.', en: 'Attack, hull and energy kits improve a weapon, a torso or a head forever, up to 10%.' },
      { pt: 'Cada fase da campanha dá um kit na primeira vitória. Quem já tinha vencido fases recebeu os kits delas.', en: 'Each campaign stage gives a kit on the first win. If you had already beaten stages, you received their kits.' },
      { pt: 'Kits também vêm nos prêmios do campeonato e podem ser comprados com moedas do jogo, até 3 por dia.', en: 'Kits also come in championship prizes and can be bought with game coins, up to 3 a day.' },
      { pt: 'Prestígio: vença a campanha inteira, recomece contra rivais mais fortes e ganhe pontos para bônus permanentes.', en: 'Prestige: beat the whole campaign, start over against stronger rivals and earn points for permanent bonuses.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Campeonato, série de vitórias e palpites', en: 'Championship, win streaks and predictions' },
    notes: [
      { pt: 'Campeonato: cinco ligas e lutas em sequência até você perder. Quem vence a liga sobe na hora e leva pacotes e coringa.', en: 'Championship: five leagues and back-to-back fights until you lose. Beat a league to move up at once and take packs and a joker.' },
      { pt: 'No ranking, você vê o próximo rival antes de lutar e pode trocar por moedas do jogo. Cinco vitórias seguidas dão uma coroa.', en: 'In ranked fights you see your next rival first and can swap for game coins. Five wins in a row earn a crown.' },
      { pt: 'Seu robô salvo ganha moedas quando alguém luta contra ele e perde.', en: 'Your saved mecha earns coins when someone fights it and loses.' },
      { pt: 'As lutas ficaram mais longas e calmas: perto de um minuto cada. Quem tiver pressa pode usar 2x, 3x ou Pular.', en: 'Fights are longer and calmer: about a minute each. In a hurry? Use 2x, 3x or Skip.' },
      { pt: 'Palpites: acerte quem vence entre dois robôs e deixe uma arma sua mais forte.', en: 'Predictions: guess which of two mechas wins and make one of your weapons stronger.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Armas de verdade', en: 'Real weapons' },
    notes: [
      { pt: '41 armas para as mãos, as costas e a base. Os robôs andam reto um para o outro, e o que eles carregam decide a luta.', en: '41 weapons for hands, back and base. Mechas walk straight at each other, and what they carry decides the fight.' },
      { pt: 'Todo robô já ganhou quatro armas comuns. Troque na Oficina, de olho na carga.', en: 'Every mecha already got four common weapons. Swap them in the Workshop, minding the load.' },
      { pt: 'Caixas de armas na Loja, e uma arma na caixa de cada ciclo. Elas fundem, viram especiais e entram em trocas e leilões.', en: 'Weapon boxes in the Shop, and one weapon in each cycle box. They fuse, become specials and can be traded or auctioned.' },
      { pt: 'Capotagem, coice, gelo, ímã e a prensa que fecha a arena. O tronco de nível alto aguenta mais carga e mais pancada.', en: 'Flips, recoil, frost, magnets and a press that closes the arena. A high-level torso carries more and takes more.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Trocas na hora e brilhantes no Fundir todas', en: 'Live trades and foils in Fuse all' },
    notes: [
      { pt: 'Proposta, contraproposta, resposta e cancelamento aparecem sozinhos em poucos segundos, sem recarregar a página.', en: 'Offers, counter-offers, answers and cancellations show up by themselves within seconds, with no page reload.' },
      { pt: 'O menu mostra quantas trocas você tem em aberto, e o sino acompanha.', en: 'The menu shows how many open trades you have, and the bell keeps up.' },
      { pt: '"Fundir todas" também junta brilhante com comum quando sobra uma de cada. Antes de arriscar o brilho, aparece um aviso.', en: '"Fuse all" also pairs a foil with a regular card when one of each is left. You are warned before risking any foil.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Postos com nível, roleta e comitê de verdade', en: 'Leveled outposts, the wheel and a real committee' },
    notes: [
      { pt: 'Um botão só no início recebe as moedas e as caixas de todos os ciclos guardados. As caixas vão para "Para abrir", na Loja.', en: 'A single button on the home page claims the coins and boxes of every stored cycle. Boxes go to "Ready to open" in the Shop.' },
      { pt: 'O posto tem o nível da carta mais fraca dele. A cada nível a meta dobra e o prêmio cresce. Quem trabalhou descansa 12 horas.', en: 'An outpost has the level of its weakest card. Each level doubles the goal and grows the prize. The crew then rests for 12 hours.' },
      { pt: 'Virada na praia: posto de evento que aceita qualquer poder e paga piloto brilhante.', en: 'New Year on the beach: an event outpost that takes any power and pays a foil pilot.' },
      { pt: 'Roleta na Loja, só com moedas do jogo e as chances à mostra.', en: 'A wheel in the Shop, for game coins only and with the odds on display.' },
      { pt: 'A cada 300 pacotes sem coringa de especial, um vem garantido.', en: 'After 300 packs without a special joker, one is guaranteed.' },
      { pt: 'No Comitê, você sugere personagens e vota sim, não ou abstenção. Cada voto paga moedas.', en: 'In the Committee you suggest characters and vote yes, no or abstain. Each vote pays coins.' },
      { pt: 'Fundir uma brilhante com uma comum agora é sorte: 75% de sair brilhante. Duas brilhantes garantem. O "Fundir todas" não mistura as duas.', en: 'Fusing a foil with a regular card is now a roll: 75% to stay foil. Two foils are certain. "Fuse all" never mixes them.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Perfil, amigos, sucataria e avisos', en: 'Profile, friends, scrapyard and notices' },
    notes: [
      { pt: 'Perfil com vitrine, medalhas e enfeites. Amigos com conversa e figurinhas.', en: 'Profile with showcase, medals and decorations. Friends with chat and stickers.' },
      { pt: 'Sucataria com quatro ofertas por ciclo e leilão com lance automático.', en: 'Scrapyard with four offers per cycle and auctions with automatic bids.' },
    ],
  },
  {
    date: '2026-12-29',
    title: { pt: 'Universos e cartas especiais', en: 'Universes and special cards' },
    notes: [
      { pt: 'Pacotes viraram universos: compre quantos quiser e abra até 5 juntos, misturando.', en: 'Packs became universes: buy as many as you like and open up to 5 together, mixed.' },
      { pt: 'Aurora, Blindada, Magma e Eclipse: cartas especiais feitas com coringas raros.', en: 'Aurora, Ironclad, Magma and Eclipse: special cards made with rare jokers.' },
    ],
  },
]
