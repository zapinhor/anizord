import type { ClassId } from '@/data/classes'
import type { GameText } from '@/data/text'
import type { EndReason, EvadeReason, Status } from '@/game/battle/events'

/** Onomatopeias de HQ, uma lista por tipo de poder. */
export const SOUNDS: Readonly<Record<ClassId, readonly GameText[]>> = {
  ataque: [{ pt: 'POU!', en: 'POW!' }, { pt: 'CREC!', en: 'CRUNCH!' }, { pt: 'BONC!', en: 'BONK!' }],
  velocidade: [{ pt: 'ZAPT!', en: 'SWISH!' }, { pt: 'TCHAC!', en: 'SNIP!' }],
  laser: [{ pt: 'FZZZT!', en: 'FZZZT!' }, { pt: 'PIÓIN!', en: 'PEW!' }],
  magia: [{ pt: 'BLÉM!', en: 'BONG!' }, { pt: 'PUFT!', en: 'POOF!' }],
  maldicao: [{ pt: 'BRRR!', en: 'BRRR!' }, { pt: 'NHEC!', en: 'CREAK!' }],
  cura: [{ pt: 'PIC!', en: 'JAB!' }, { pt: 'TÓIN!', en: 'BOING!' }],
  resistencia: [{ pt: 'BLAM!', en: 'BLAM!' }, { pt: 'TUM!', en: 'THUD!' }],
  caos: [{ pt: 'BÓIN!', en: 'BOING!' }, { pt: 'OPS!', en: 'OOPS!' }, { pt: 'PRÓIM!', en: 'SPROING!' }],
}

export const BLOCKED: GameText = { pt: 'CLANG!', en: 'CLANG!' }
export const CLASH: GameText = { pt: 'TROMBADA!', en: 'CRASH!' }
export const SHATTERED: GameText = { pt: 'escudo quebrado!', en: 'shield broken!' }
export const FLIPPED: GameText = { pt: 'CAPOTOU!', en: 'FLIPPED!' }
export const KNOCKOUT: GameText = { pt: 'CABRUM!', en: 'KABOOM!' }

export const EVADES: Readonly<Record<EvadeReason, GameText>> = {
  errou: { pt: 'errou!', en: 'missed!' },
  esquivou: { pt: 'esquivou!', en: 'dodged!' },
  longe: { pt: 'longe demais!', en: 'too far!' },
  desviou: { pt: 'o ímã desviou!', en: 'the magnet bent it!' },
}

export const STATUS_LABELS: Readonly<Record<Status, GameText>> = {
  protegido: { pt: 'Protegido', en: 'Guarded' },
  enfraquecido: { pt: 'Enfraquecido', en: 'Weakened' },
  atordoado: { pt: 'Atordoado', en: 'Stunned' },
  derrubado: { pt: 'Capotado', en: 'Flipped over' },
  gelado: { pt: 'Congelando', en: 'Freezing' },
  cego: { pt: 'Na fumaça', en: 'In the smoke' },
}

export const REASONS: Readonly<Record<EndReason, GameText>> = {
  nocaute: { pt: 'Nocaute em {seconds} s', en: 'Knockout in {seconds} s' },
  arena: { pt: 'A arena terminou o serviço em {seconds} s', en: 'The arena finished the job in {seconds} s' },
  tempo: { pt: 'Tempo esgotado: venceu quem tinha mais casco', en: 'Time is up: the healthier hull wins' },
}

export const FIGHT = {
  title: { pt: 'Lutar', en: 'Fight' },
  campaign: { pt: 'Campanha', en: 'Campaign' },
  campaignText: { pt: 'Dez oponentes, um de cada vez. A primeira vitória em cada fase paga moedas e um kit.', en: 'Ten opponents, one at a time. The first win on each stage pays coins and a kit.' },
  campaignTextGuest: { pt: 'Dez oponentes, um de cada vez. Vença um para liberar o próximo.', en: 'Ten opponents, one at a time. Beat one to unlock the next.' },
  ranked: { pt: 'Luta de ranking', en: 'Ranked fight' },
  rankedText: { pt: 'Contra o robô de um jogador com troféus parecidos. {left} lutas ainda pagam moedas neste ciclo.', en: "Against the mecha of a player with similar trophies. {left} fights still pay coins this cycle." },
  practice: { pt: 'Treino', en: 'Practice' },
  practiceText: { pt: 'Contra um robô montado na hora, sem valer nada além da prática.', en: 'Against a mecha built on the spot, for practice only.' },
  start: { pt: 'Lutar!', en: 'Fight!' },
  retry: { pt: 'Lutar de novo', en: 'Fight again' },
  next: { pt: 'Próxima fase', en: 'Next stage' },
  back: { pt: 'Escolher oponente', en: 'Pick an opponent' },
  repair: { pt: 'Mexer no robô', en: 'Tune the mecha' },
  locked: { pt: 'Vença a fase {stage}', en: 'Beat stage {stage}' },
  beaten: { pt: 'Vencida', en: 'Beaten' },
  prize: { pt: '{count} moedas na primeira vitória', en: '{count} coins on the first win' },
  stage: { pt: 'Fase {stage}', en: 'Stage {stage}' },
  yourMecha: { pt: 'Seu robô', en: 'Your mecha' },
  versus: { pt: 'contra', en: 'versus' },
  hull: { pt: 'Casco de {name}', en: '{name} hull' },
  attack: { pt: 'Ataque por segundo', en: 'Attack per second' },
  fusionBar: { pt: 'Barra de fusão de {name}', en: '{name} fusion bar' },
  time: { pt: 'Tempo de luta', en: 'Fight time' },
  scene: { pt: 'Luta entre {a} e {b}', en: 'Fight between {a} and {b}' },
  speed: { pt: 'Velocidade {speed}x', en: 'Speed {speed}x' },
  skip: { pt: 'Pular', en: 'Skip' },
  effects: { pt: 'Reduzir efeitos', en: 'Reduce effects' },
  go: { pt: 'LUTA!', en: 'FIGHT!' },
  fusionCall: { pt: 'Golpe Fusão', en: 'Fusion Strike' },
  won: { pt: 'Vitória!', en: 'Victory!' },
  lost: { pt: 'Derrota', en: 'Defeat' },
  wonText: { pt: '{name} virou sucata de estimação.', en: '{name} is now someone\'s pet scrap.' },
  lostText: { pt: '{name} levou esta. Ajuste o robô e volte.', en: '{name} takes this one. Tune the mecha and come back.' },
  damage: { pt: 'Dano causado', en: 'Damage dealt' },
  healed: { pt: 'Casco recuperado', en: 'Hull recovered' },
  fusionDamage: { pt: 'Dano de fusão', en: 'Fusion damage' },
  highlight: { pt: 'Destaque: {name} ({slot}), com {percent}% do dano', en: 'Standout: {name} ({slot}), with {percent}% of the damage' },
  reward: { pt: 'Você ganhou', en: 'You got' },
  trophiesUp: { pt: '+{count} troféus', en: '+{count} trophies' },
  trophiesDown: { pt: '{count} troféus', en: '{count} trophies' },
  newPilot: { pt: 'Piloto novo!', en: 'New pilot!' },
  saving: { pt: 'Registrando o resultado…', en: 'Saving the result…' },
  notSaved: { pt: 'O resultado não foi registrado.', en: 'The result was not saved.' },
  challengeTitle: { pt: 'Desafio recebido', en: 'Challenge received' },
  challengeText: { pt: '{name} está esperando por você. Desafio não vale troféus nem moedas.', en: '{name} is waiting for you. Challenges are not worth trophies or coins.' },
  share: { pt: 'Desafiar um amigo', en: 'Challenge a friend' },
  shareText: { pt: 'Quem abrir o link luta contra o seu robô salvo, com ou sem conta.', en: 'Whoever opens the link fights your saved mecha, with or without an account.' },
  copy: { pt: 'Copiar link de desafio', en: 'Copy challenge link' },
  copied: { pt: 'Link copiado.', en: 'Link copied.' },
  copyByHand: { pt: 'O navegador não deixou copiar. Copie daqui:', en: 'The browser blocked copying. Copy it from here:' },
} as const satisfies Record<string, GameText>
