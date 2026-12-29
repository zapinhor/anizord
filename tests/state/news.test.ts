import { describe, expect, it } from 'vitest'
import { PILOTS } from '@/data/pilots'
import type { FeedEntry } from '@/net/types'
import { newsLine, timeAgo } from '@/state/news'

const entry = (kind: string, data: Record<string, unknown>) => ({ kind, player: 'Ana', data, at: 0 }) as FeedEntry

describe('mural de novidades', () => {
  it('monta a frase com o item', () => {
    const pilot = PILOTS[0]
    expect(newsLine(entry('lendario', { ref: String(pilot?.id) }))?.item?.pt).toBe(pilot?.name)
    const part = newsLine(entry('leilao', { kind: 'peca', ref: 'farol:cabeca', level: 2, price: 90 }))
    expect(part?.values).toMatchObject({ player: 'Ana', level: 2, price: 90 })
    expect(newsLine(entry('especial', { kind: 'peca', ref: 'farol:cabeca', edition: 'magma' }))?.item?.pt).toBe('Cabeça Farol Magma')
    expect(newsLine(entry('especial', { kind: 'peca', ref: 'farol:cabeca', edition: 'nada' }))).toBeNull()
    expect(newsLine(entry('troca', { with: 'Beto' }))?.values).toEqual({ player: 'Ana', other: 'Beto' })
  })

  it('conta o coringa da roleta e a aprovação do comitê', () => {
    expect(newsLine(entry('roleta', { kind: 'coringa', ref: 'magma' }))?.item?.pt).toContain('Magma')
    expect(newsLine(entry('comite', { candidate: 1, name: 'Neji Hyuuga' }))).toMatchObject({ values: { player: 'Ana' }, item: { pt: 'Neji Hyuuga', en: 'Neji Hyuuga' } })
    expect(newsLine(entry('roleta', {}))).toBeNull()
    expect(newsLine(entry('comite', {}))).toBeNull()
  })

  it('ignora notícia que não conhece', () => {
    expect(newsLine(entry('novidade', { ref: '1' }))).toBeNull()
    expect(newsLine(entry('fusao', { kind: 'peca', ref: 'nada:cabeca' }))).toBeNull()
    expect(newsLine(entry('troca', {}))).toBeNull()
  })

  it('diz há quanto tempo foi', () => {
    expect(timeAgo(-5).count).toBe(0)
    expect(timeAgo(150).count).toBe(2)
    expect(timeAgo(7300).count).toBe(2)
    expect(timeAgo(200_000).count).toBe(2)
  })
})
