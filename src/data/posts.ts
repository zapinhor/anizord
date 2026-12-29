import type { ClassId } from './classes'
import type { PackRef } from './packs'
import type { GameText } from './text'

/** Posto: quatro pilotos parados juntam pontos a cada ciclo. Barra cheia vira prêmio. Vai para o banco por "npm run db:catalog". */
export interface Post {
  readonly id: 'padaria' | 'antena' | 'fundicao'
  readonly name: GameText
  readonly text: GameText
  readonly goal: number
  /** O que cada barra cheia entrega: um pacote fechado ou um coringa comum. */
  readonly prize: { readonly kind: PackRef['kind']; readonly ref: PackRef['pack'] } | { readonly kind: 'coringa'; readonly ref: 'coringa' }
  /** O poder que rende metade a mais em cada lugar. */
  readonly slots: readonly ClassId[]
}

export const POSTS: readonly Post[] = [
  {
    id: 'padaria',
    name: { pt: 'Padaria 24 horas', en: '24-hour bakery' },
    text: { pt: 'O forno não para e o robô padeiro tirou férias.', en: 'The oven never stops and the baker robot is on vacation.' },
    goal: 120,
    prize: { kind: 'peca', ref: 'geral' },
    slots: ['ataque', 'resistencia', 'velocidade', 'laser'],
  },
  {
    id: 'antena',
    name: { pt: 'Antena da Lua', en: 'Moon antenna' },
    text: { pt: 'Capta sinais de outros universos. E a rádio da vizinha.', en: "Picks up signals from other universes. And the neighbor's radio." },
    goal: 240,
    prize: { kind: 'piloto', ref: 'geral' },
    slots: ['magia', 'laser', 'cura', 'velocidade'],
  },
  {
    id: 'fundicao',
    name: { pt: 'Fundição do vulcão', en: 'Volcano foundry' },
    text: { pt: 'Lava de graça, seguro nem tanto.', en: 'Free lava. Insurance, not so much.' },
    goal: 600,
    prize: { kind: 'coringa', ref: 'coringa' },
    slots: ['maldicao', 'caos', 'ataque', 'resistencia'],
  },
]

export const POST_BY_ID: ReadonlyMap<string, Post> = new Map(POSTS.map((post) => [post.id, post]))
