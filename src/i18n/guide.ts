import type { GameText } from '@/data/text'

/** Ordem e texto da página "Como jogar". O desenho de cada cartão fica em src/ui/guide-art.tsx. */
export type GuideId =
  | 'robo' | 'ciclo' | 'caixa' | 'loja'
  | 'armas' | 'carga' | 'combina' | 'golpes'
  | 'poder' | 'set' | 'energia' | 'sincronia'
  | 'par' | 'mistura' | 'coringa' | 'especial' | 'album' | 'bicos'
  | 'luta' | 'campanha' | 'ranking' | 'serie' | 'defesa' | 'campeonato' | 'palpite' | 'kits' | 'prestigio' | 'desafio'
  | 'troca' | 'leilao' | 'trava' | 'desejo'
  | 'posto' | 'roleta' | 'sucata' | 'perfil' | 'amigos' | 'comite'

export interface GuideCard {
  readonly id: GuideId
  readonly title: GameText
  readonly text: GameText
}

export const GUIDE_INTRO: GameText = {
  pt: 'Monte um robô com pilotos, peças e armas, faça a coleção render e mande o robô brigar.',
  en: 'Build a mecha from pilots, parts and weapons, make your collection earn coins and send the mecha to fight.',
}

export const GUIDE: readonly { readonly title: GameText; readonly cards: readonly GuideCard[] }[] = [
  {
    title: { pt: 'Primeiro ciclo', en: 'First cycle' },
    cards: [
      { id: 'robo', title: { pt: 'Um robô, cinco pilotos', en: 'One mecha, five pilots' }, text: { pt: 'Cabeça, tronco, dois braços e pernas. Cada parte leva uma peça e um piloto.', en: 'Head, torso, two arms and legs. Each takes one part and one pilot.' } },
      { id: 'ciclo', title: { pt: 'Moedas a cada {hours} horas', en: 'Coins every {hours} hours' }, text: { pt: 'Cada carta rende pela melhor cópia que você tem. Guarda até {cycles} ciclos enquanto você está fora, e um botão recebe todos.', en: 'Each card earns through your best copy. Up to {cycles} cycles are stored while you are away, and one button claims them all.' } },
      { id: 'caixa', title: { pt: 'Caixa grátis', en: 'Free box' }, text: { pt: 'Cada ciclo também traz uma caixa com {cards} cartas ou mais, entre pilotos, peças e armas. Ela vai para "Para abrir", na Loja.', en: 'Each cycle also brings a box with {cards} cards or more: pilots, parts and weapons. It goes to "Ready to open" in the Shop.' } },
      { id: 'loja', title: { pt: 'Universos e caixas', en: 'Universes and boxes' }, text: { pt: 'Compre quantos quiser e abra até {open} de uma vez, misturando. Cada um traz {cards} cartas ou mais. As extras são brilhantes, que rendem o dobro, ou coringas, que valem como cópia na fusão.', en: 'Buy as many as you like and open up to {open} at once, mixed. Each gives {cards} cards or more. Extras are foils, which earn double, or jokers, which count as a copy when fusing.' } },
    ],
  },
  {
    title: { pt: 'Armas', en: 'Weapons' },
    cards: [
      { id: 'armas', title: { pt: 'Quem bate são as armas', en: 'The weapons do the hitting' }, text: { pt: 'São {count}: duas nas mãos, uma nas costas e uma na base. Os robôs andam reto um para o outro e cada arma trabalha sozinha.', en: 'There are {count}: two in the hands, one on the back and one on the base. The mechas walk straight at each other and every weapon works on its own.' } },
      { id: 'carga', title: { pt: 'Arma pesa', en: 'Weapons weigh' }, text: { pt: 'O robô aguenta {base} de carga, mais {level} por nível da peça do tronco acima do I. Com arma pesada em uma mão, sobra menos para o resto.', en: 'A mecha carries {base} load, plus {level} per torso part level above I. A heavy weapon in one hand leaves less for the rest.' } },
      { id: 'combina', title: { pt: 'Piloto e tronco certos', en: 'The right pilot and torso' }, text: { pt: 'A arma rende +{match}% com piloto do poder dela e +{torso}% com o tronco do set que combina. O nível da arma também aumenta o dano.', en: 'A weapon does +{match}% with a pilot of its power and +{torso}% with the torso of its matching set. Weapon level also raises the damage.' } },
      { id: 'golpes', title: { pt: 'Cada uma ganha de um jeito', en: 'Each one wins its own way' }, text: { pt: 'Serra gira sem parar, morteiro cai por cima do escudo, rampa vira o rival de costas. Caído, o robô só usa as armas que giram, lançam por cima ou pulsam.', en: 'Saws never stop, mortars drop over shields, ramps flip the rival on its back. On the ground, only spinning, lobbing and pulsing weapons keep working.' } },
    ],
  },
  {
    title: { pt: 'Montar bem', en: 'Building well' },
    cards: [
      { id: 'poder', title: { pt: 'Cada um no seu lugar', en: 'Everyone in their place' }, text: { pt: 'O piloto rende +{power}% na peça do poder dele e +{slot}% na parte do corpo em que é melhor.', en: 'A pilot does +{power}% on a part of their power and +{slot}% in their best body part.' } },
      { id: 'set', title: { pt: 'Bônus de set', en: 'Set bonus' }, text: { pt: '3 peças do mesmo set dão metade do bônus. As 5 dão tudo.', en: '3 parts of the same set give half the bonus. All 5 give it in full.' } },
      { id: 'energia', title: { pt: 'Conta de luz', en: 'Power bill' }, text: { pt: 'Piloto raro gasta mais energia. O do tronco não gasta e ainda aumenta o limite.', en: 'Rare pilots use more energy. The torso pilot uses none and raises the limit.' } },
      { id: 'sincronia', title: { pt: 'Amigos de elenco', en: 'Castmates' }, text: { pt: 'Pilotos do mesmo anime dão casco e dano: {two}% com 2, {three}% com 3 e {five}% com 5.', en: 'Pilots from the same anime add hull and damage: {two}% with 2, {three}% with 3 and {five}% with 5.' } },
    ],
  },
  {
    title: { pt: 'Crescer', en: 'Growing' },
    cards: [
      { id: 'par', title: { pt: 'Dois iguais sobem', en: 'Two of a kind level up' }, text: { pt: 'Dois iguais do mesmo nível viram um só, um nível acima. A moldura mostra o nível, de I a V. Brilhante com comum sai brilhante em {foil}% das vezes; duas brilhantes, sempre.', en: 'Two equal ones of the same level become one, a level higher. The frame shows the level, from I to V. A foil with a regular card stays foil {foil}% of the time; two foils always do.' } },
      { id: 'mistura', title: { pt: 'Três diferentes viram surpresa', en: 'Three different ones, one surprise' }, text: { pt: 'Três do mesmo tipo e nível viram um sorteado, um nível acima.', en: 'Three of the same kind and level become a random one, a level higher.' } },
      { id: 'coringa', title: { pt: 'Coringa vale cópia', en: 'Jokers count as copies' }, text: { pt: 'O coringa comum entra no lugar das cópias que faltam: 1 no nível 1, 2 no nível 2, até o 4.', en: 'A regular joker stands in for missing copies: 1 at level 1, 2 at level 2, up to level 4.' } },
      { id: 'especial', title: { pt: 'Cartas especiais', en: 'Special cards' }, text: { pt: 'Cada especial tem seu coringa, raríssimo, que só funde com um nível: Aurora III, Blindada IV, Magma e Eclipse V. Ela não tem nível e tem renda própria.', en: 'Each special has its own very rare joker that only fuses with one level: Aurora III, Ironclad IV, Magma and Eclipse V. It has no level and earns its own income.' } },
      { id: 'album', title: { pt: 'Completar paga', en: 'Completing pays' }, text: { pt: 'Set completo: +{set} moedas por ciclo. Anime completo: +{universe}. Cresce com o nível.', en: 'Full set: +{set} coins per cycle. Full anime: +{universe}. Grows with level.' } },
      { id: 'bicos', title: { pt: 'Bicos', en: 'Odd jobs' }, text: { pt: 'Piloto parado pode trabalhar por alguns ciclos e trazer moedas, peça ou outro piloto.', en: 'Idle pilots can work for a few cycles and bring coins, a part or another pilot.' } },
      { id: 'posto', title: { pt: 'Postos', en: 'Outposts' }, text: { pt: 'Quatro pilotos juntam pontos por ciclo até a barra encher. O nível é o da carta mais fraca: quanto maior, mais prêmio. Depois, a equipe descansa {rest} horas.', en: 'Four pilots earn points each cycle until the bar is full. The level is that of the weakest card: the higher, the bigger the prize. Then the crew rests {rest} hours.' } },
      { id: 'roleta', title: { pt: 'Roleta', en: 'The wheel' }, text: { pt: 'Na Loja, {price} moedas do jogo por volta, com as chances à mostra. E a cada {pity} pacotes sem coringa de especial, um vem garantido.', en: 'In the Shop, {price} game coins per spin, with the odds on display. And after {pity} packs without a special joker, one is guaranteed.' } },
      { id: 'sucata', title: { pt: 'Sucataria', en: 'Scrapyard' }, text: { pt: 'Quatro ofertas por ciclo, só para você. Quando o ciclo vira, a carga troca.', en: 'Four offers per cycle, just for you. When the cycle turns, the load changes.' } },
    ],
  },
  {
    title: { pt: 'Lutar', en: 'Fighting' },
    cards: [
      { id: 'luta', title: { pt: 'Ele briga sozinho', en: 'It fights on its own' }, text: { pt: 'Você monta, ele resolve. A arena fecha aos {press} segundos e a luta acaba em {max}.', en: 'You build, it handles the rest. The arena closes at {press} seconds and the fight ends by {max}.' } },
      { id: 'campanha', title: { pt: 'Campanha', en: 'Campaign' }, text: { pt: '{stages} oponentes, um de cada vez. A primeira vitória em cada um paga moedas e um kit.', en: '{stages} opponents, one at a time. The first win against each one pays coins and a kit.' } },
      { id: 'ranking', title: { pt: 'Ranking', en: 'Ranking' }, text: { pt: 'Lute contra robôs de outros jogadores por troféus. {paid} lutas por ciclo pagam moedas, e {wins} vitórias dão um piloto.', en: 'Fight other players’ mechas for trophies. {paid} fights per cycle pay coins, and {wins} wins earn a pilot.' } },
      { id: 'serie', title: { pt: 'Série de vitórias', en: 'Win streak' }, text: { pt: 'Você vê o próximo rival e pode trocar por {skip} moedas. A cada {goal} vitórias seguidas, uma coroa: com ela, o próximo piloto de prêmio não vem comum.', en: 'You see your next rival and can swap for {skip} coins. Every {goal} wins in a row earn a crown: with it, your next prize pilot is not a common one.' } },
      { id: 'defesa', title: { pt: 'Seu robô defende', en: 'Your mecha defends' }, text: { pt: 'Quem luta contra o seu robô salvo e perde deixa {coins} moedas para você, até {limit} vezes por ciclo.', en: 'Whoever fights your saved mecha and loses leaves you {coins} coins, up to {limit} times per cycle.' } },
      { id: 'campeonato', title: { pt: 'Campeonato', en: 'Championship' }, text: { pt: '{leagues} ligas, {runs} entradas por dia. As lutas seguem até você perder. Vença todas e suba de liga na hora, com prêmio.', en: '{leagues} leagues, {runs} entries a day. Fights go on until you lose. Beat them all to move up at once, with a prize.' } },
      { id: 'palpite', title: { pt: 'Palpites', en: 'Predictions' }, text: { pt: 'Diga quem vence entre dois robôs. Acertou, uma arma sua fica até {step}% mais forte, com teto de {max}%.', en: 'Say which of two mechas wins. If you are right, one of your weapons gets up to {step}% stronger, capped at {max}%.' } },
      { id: 'kits', title: { pt: 'Kits de ferramentas', en: 'Toolkits' }, text: { pt: 'Ataque melhora arma, casco melhora tronco e energia melhora cabeça. Cada kit dá +{step}% para sempre, até {max}% por carta.', en: 'Attack improves weapons, hull improves torsos and energy improves heads. Each kit gives +{step}% forever, up to {max}% per card.' } },
      { id: 'prestigio', title: { pt: 'Prestígio', en: 'Prestige' }, text: { pt: 'Venceu a campanha toda? Recomece só ela, contra rivais {rival}% mais fortes a cada vez, e ganhe {points} pontos para bônus que nunca somem.', en: 'Beat the whole campaign? Restart only the campaign, against rivals {rival}% stronger each time, and earn {points} points for bonuses that never go away.' } },
      { id: 'desafio', title: { pt: 'Link de desafio', en: 'Challenge link' }, text: { pt: 'Copie o link do seu robô e mande para um amigo. Ele luta mesmo sem conta.', en: 'Copy your mecha link and send it to a friend. They can fight without an account.' } },
    ],
  },
  {
    title: { pt: 'Comunidade', en: 'Community' },
    cards: [
      { id: 'troca', title: { pt: 'Trocas', en: 'Trades' }, text: { pt: 'Até {side} itens de cada lado. Dá para aceitar, recusar ou responder. Vence em {hours} horas.', en: 'Up to {side} items on each side. Accept, decline or counter. Expires in {hours} hours.' } },
      { id: 'leilao', title: { pt: 'Leilões', en: 'Auctions' }, text: { pt: 'As moedas saem no lance e voltam se alguém cobrir. O automático cobre por você até o teto. A casa fica com {fee}% da venda.', en: 'Coins leave with your bid and return if you are outbid. Automatic bids go up to your limit. The house keeps {fee}% of the sale.' } },
      { id: 'trava', title: { pt: 'Trava', en: 'Lock' }, text: { pt: 'Ninguém pode pedir um item travado, e ele não some em fusão.', en: 'No one can ask for a locked item, and it cannot be lost in a fusion.' } },
      { id: 'desejo', title: { pt: 'Lista de desejos', en: 'Wishlist' }, text: { pt: 'Marque o que procura. Quem tem consegue achar você, e você vê quem tem.', en: 'Mark what you are after. Owners can find you, and you can see who has it.' } },
      { id: 'perfil', title: { pt: 'Perfil e medalhas', en: 'Profile and medals' }, text: { pt: 'Mostre {showcase} cartas na vitrine, junte medalhas e compre enfeites. Eles não mudam a luta.', en: 'Show {showcase} cards, collect medals and buy decorations. They do not change fights.' } },
      { id: 'amigos', title: { pt: 'Amigos', en: 'Friends' }, text: { pt: 'Peça amizade pelo nome e converse por texto ou figurinha. Dá para bloquear quem incomoda.', en: 'Add friends by name and chat with text or stickers. You can block anyone who bothers you.' } },
      { id: 'comite', title: { pt: 'Comitê', en: 'Committee' }, text: { pt: 'Sugira personagens e vote sim, não ou abstenção. {votes} pontos decidem na hora, e cada voto paga {coins} moedas.', en: 'Suggest characters and vote yes, no or abstain. {votes} points settle it at once, and each vote pays {coins} coins.' } },
    ],
  },
]

export const ABOUT = {
  whatTitle: { pt: 'O que é', en: 'What it is' },
  what: {
    pt: '{game} é um jogo gratuito de fã: cinco pilotos de anime viram as partes de um robô, e os robôs brigam sozinhos. Não vende nada e não tem anúncio.',
    en: '{game} is a free fan game: five anime pilots become the parts of a mecha, and the mechas fight on their own. It sells nothing and has no ads.',
  },
  fanTitle: { pt: 'Projeto de fã', en: 'Fan project' },
  fan: {
    pt: 'Não tem ligação com autores, estúdios, editoras ou donos das obras citadas. Nomes e imagens de personagens e de obras pertencem aos seus donos.',
    en: 'It has no connection to the authors, studios, publishers or owners of the works mentioned. Names and images of characters and works belong to their owners.',
  },
  dataTitle: { pt: 'De onde vêm os dados', en: 'Where the data comes from' },
  data: {
    pt: 'Nomes, obras e número de favoritos vêm do AniList. O jogo guarda uma cópia desses dados. As imagens dos personagens e das obras não ficam no jogo: seu navegador as carrega direto do servidor do AniList.',
    en: 'Names, works and favorite counts come from AniList. The game keeps a copy of that data. Images of characters and works are not stored in the game: your browser loads them straight from the AniList server.',
  },
  anilist: { pt: 'Abrir o AniList', en: 'Open AniList' },
  artTitle: { pt: 'Desenhos', en: 'Artwork' },
  art: { pt: 'Robôs, cenários e ícones são originais, desenhados por código para este jogo.', en: 'Mechas, scenery and icons are original, drawn by code for this game.' },
  accountTitle: { pt: 'Sua conta', en: 'Your account' },
  account: {
    pt: 'Com conta, o banco guarda seu e-mail, o nome de piloto, a coleção e as lutas. Os outros jogadores veem o nome, os troféus, o robô, os desejos, o perfil, o que você abre nos pacotes e os itens que dá para trocar; o e-mail, não. As conversas aparecem só para os dois amigos e ficam no banco, até as 200 últimas. Sem conta, tudo fica só neste navegador.',
    en: 'With an account, the database stores your email, pilot name, collection and fights. Other players see your name, trophies, mecha, wishes, profile, what you open from packs and tradable items, but not your email. Chats are shown only to the two friends and are stored in the database, up to the last 200. Without an account, everything stays in this browser only.',
  },
} as const satisfies Record<string, GameText>
