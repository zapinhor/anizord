import { describe, expect, it } from 'vitest'
import { CLASSES } from '@/data/classes'
import * as moves from '@/data/moves'
import { OPPONENTS } from '@/data/opponents'
import { RARITIES } from '@/data/rarities'
import { RIVALRIES } from '@/data/rivals'
import { SETS, STAT_LABELS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import type { GameText } from '@/data/text'
import { detectLang, isLang, translate } from '@/i18n/translate'
import * as account from '@/i18n/account'
import * as collection from '@/i18n/collection'
import * as market from '@/i18n/market'
import * as workshop from '@/i18n/workshop'
import * as battle from '@/i18n/battle'
import * as systems from '@/i18n/systems'
import { JOBS } from '@/data/jobs'
import { CUP } from '@/data/cup'
import * as arena from '@/i18n/arena'
import * as guide from '@/i18n/guide'
import * as ranking from '@/i18n/ranking'
import { ERRORS, NAV, UI } from '@/i18n/ui'
import * as places from '@/i18n/places'
import * as social from '@/i18n/social'
import { COSMETICS } from '@/data/cosmetics'
import { MEDAL_GROUPS } from '@/data/medals'
import { POSTS } from '@/data/posts'
import { STICKERS } from '@/data/stickers'

/** Junta todo objeto { pt, en } que existir dentro dos dados. */
function collect(value: unknown): GameText[] {
  if (typeof value !== 'object' || value === null) return []
  if ('pt' in value || 'en' in value) return [value as GameText]
  return Object.values(value).flatMap(collect)
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

describe('textos em português e inglês', () => {
  const texts = collect([UI, NAV, ERRORS, { ...account }, { ...collection }, { ...market }, { ...workshop }, { ...battle }, { ...ranking }, { ...systems }, { ...guide }, { ...arena }, CUP, { ...places }, { ...social }, COSMETICS, MEDAL_GROUPS, POSTS, STICKERS, JOBS, SETS, STAT_LABELS, OPPONENTS, CLASSES, RARITIES, SLOT_LABELS, RIVALRIES, { ...moves }])

  it('todo texto tem as duas versões preenchidas', () => {
    expect(texts.length).toBeGreaterThan(200)
    for (const text of texts) {
      expect(text.pt.trim()).not.toBe('')
      expect(text.en.trim()).not.toBe('')
    }
  })

  it('as duas versões usam as mesmas chaves', () => {
    for (const text of texts) expect(placeholders(text.en)).toEqual(placeholders(text.pt))
  })

  it('troca as chaves e formata números no idioma', () => {
    expect(translate(UI.favourites, 'pt', { count: 12345 })).toBe('12.345 favoritos no AniList')
    expect(translate(UI.favourites, 'en', { count: 12345 })).toBe('12,345 favorites on AniList')
    expect(translate(UI.cost, 'en')).toBe('cost {cost}')
  })

  it('escolhe o idioma pelo navegador', () => {
    expect(detectLang(['pt-PT', 'en'])).toBe('pt')
    expect(detectLang(['es-AR'])).toBe('en')
    expect(detectLang([])).toBe('pt')
    expect(isLang('en')).toBe(true)
    expect(isLang('fr')).toBe(false)
  })
})
