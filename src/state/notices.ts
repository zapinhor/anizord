import { MEDAL_BY_ID, MEDAL_GROUPS } from '@/data/medals'
import type { GameText } from '@/data/text'
import { NOTICE_LINES } from '@/i18n/social'
import { ALBUM } from '@/i18n/systems'
import type { Card, Notice } from '@/net/types'
import { nameOf } from './items'
import { cardOf } from './news'

export type NoticeTopic = 'leiloes' | 'trocas' | 'amigos' | 'medalhas' | 'comite'

export interface NoticeLine {
  readonly topic: NoticeTopic
  readonly text: GameText
  readonly values: Readonly<Record<string, string | number>>
  readonly item: GameText | null
  readonly card: Card | null
  /** Tela onde o aviso se resolve. */
  readonly href: string
}

const TOPICS: Readonly<Record<keyof typeof NOTICE_LINES, NoticeTopic>> = {
  lance: 'leiloes',
  superado: 'leiloes',
  venceu: 'leiloes',
  vendeu: 'leiloes',
  'sem-lances': 'leiloes',
  proposta: 'trocas',
  contraproposta: 'trocas',
  aceita: 'trocas',
  recusada: 'trocas',
  amizade: 'amigos',
  'amizade-aceita': 'amigos',
  medalha: 'medalhas',
  'sugestao-aprovada': 'comite',
  'sugestao-recusada': 'comite',
}
const HREF: Readonly<Record<NoticeTopic, string>> = { leiloes: '/leiloes/', trocas: '/trocas/', amigos: '/amigos/', medalhas: '/perfil/', comite: '/comite/' }

const isKind = (kind: string): kind is keyof typeof NOTICE_LINES => Object.hasOwn(NOTICE_LINES, kind)

/** Quem ganha vários níveis de uma vez vê só o mais alto de cada grupo. */
function medalNames(ids: unknown): GameText | null {
  const all = Array.isArray(ids) ? ids.flatMap((id) => MEDAL_BY_ID.get(String(id)) ?? []) : []
  const medals = all.filter((medal) => !all.some((other) => other.stat === medal.stat && other.goal > medal.goal))
  if (medals.length === 0) return null
  const join = (lang: keyof GameText) => medals.map(({ stat, tier }) => `${MEDAL_GROUPS[stat].name[lang]} (${ALBUM[tier][lang]})`).join(', ')
  return { pt: join('pt'), en: join('en') }
}

/** Frase de um aviso. Null se esta versão do site não conhece o tipo ou a carta. */
export function noticeLine({ kind, data }: Notice): NoticeLine | null {
  if (!isKind(kind)) return null
  const topic = TOPICS[kind]
  const card = topic === 'leiloes' ? cardOf(data) : null
  const name = typeof data.name === 'string' ? data.name : '?'
  const item = card ? nameOf(card) : topic === 'medalhas' ? medalNames(data.medals) : topic === 'comite' ? { pt: name, en: name } : null
  if ((topic === 'leiloes' || topic === 'medalhas') && !item) return null
  const values = { name, price: typeof data.price === 'number' ? data.price : 0 }
  return { topic, text: NOTICE_LINES[kind], values, item, card, href: HREF[topic] }
}
