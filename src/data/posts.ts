import type { ClassId } from './classes'
import type { PackRef } from './packs'
import type { GameText } from './text'

/**
 * Posto: quatro pilotos parados juntam pontos a cada ciclo, até a barra encher e virar prêmio.
 * O nível é o da carta mais fraca de lá: a cada nível, a meta dobra e o prêmio cresce.
 * Vai para o banco por "npm run db:catalog".
 */
export interface Post {
  readonly id: 'padaria' | 'antena' | 'fundicao' | 'virada'
  readonly name: GameText
  readonly text: GameText
  /** Pontos da barra no nível I. */
  readonly goal: number
  /** O que a barra cheia entrega: um pacote fechado, um coringa comum ou um piloto brilhante. */
  readonly prize: PackRef | { readonly kind: 'coringa'; readonly pack: 'coringa' } | { readonly kind: 'brilhante'; readonly pack: 'piloto' }
  /** Quanto vem em cada nível, em %. 150 é um certo e outro em metade das vezes. */
  readonly prizes: readonly [number, number, number, number, number]
  /** O poder que rende metade a mais em cada lugar. Null aceita qualquer um como certo. */
  readonly slots: readonly (ClassId | null)[]
  /** Evento: depois desta data ninguém mais entra. */
  readonly endsAt?: string
}

export const POSTS: readonly Post[] = [
  {
    id: 'virada',
    name: { pt: 'Virada na praia', en: 'New Year on the beach' },
    text: { pt: 'Alguém precisa vigiar os fogos. E a farofa.', en: 'Someone has to watch the fireworks. And the snacks.' },
    goal: 72,
    prize: { kind: 'brilhante', pack: 'piloto' },
    prizes: [100, 125, 150, 175, 200],
    slots: [null, null, null, null],
    endsAt: '2027-01-10T04:00:00Z',
  },
  {
    id: 'padaria',
    name: { pt: 'Padaria 24 horas', en: '24-hour bakery' },
    text: { pt: 'O forno não para e o robô padeiro tirou férias.', en: 'The oven never stops and the baker robot is on vacation.' },
    goal: 48,
    prize: { kind: 'peca', pack: 'geral' },
    prizes: [100, 150, 200, 250, 300],
    slots: ['ataque', 'resistencia', 'velocidade', 'laser'],
  },
  {
    id: 'antena',
    name: { pt: 'Antena da Lua', en: 'Moon antenna' },
    text: { pt: 'Capta sinais de outros universos. E a rádio da vizinha.', en: "Picks up signals from other universes. And the neighbor's radio." },
    goal: 96,
    prize: { kind: 'piloto', pack: 'geral' },
    prizes: [100, 150, 200, 250, 300],
    slots: ['magia', 'laser', 'cura', 'velocidade'],
  },
  {
    id: 'fundicao',
    name: { pt: 'Fundição do vulcão', en: 'Volcano foundry' },
    text: { pt: 'Lava de graça, seguro nem tanto.', en: 'Free lava. Insurance, not so much.' },
    goal: 320,
    prize: { kind: 'coringa', pack: 'coringa' },
    prizes: [100, 125, 150, 175, 200],
    slots: ['maldicao', 'caos', 'ataque', 'resistencia'],
  },
]

export const POST_BY_ID: ReadonlyMap<string, Post> = new Map(POSTS.map((post) => [post.id, post]))
