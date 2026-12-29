import { describe, expect, it } from 'vitest'
import { CANDIDATES } from '@/data/candidates'
import { COSMETICS } from '@/data/cosmetics'
import { RULES } from '@/data/economy'
import { MEDAL_GROUPS, MEDALS } from '@/data/medals'
import { PILOT_BY_ID, PILOTS } from '@/data/pilots'
import { POSTS } from '@/data/posts'
import type { FeedEntry, Notice } from '@/net/types'
import { readyBids } from '@/state/bids'
import { newsLine, openedIn } from '@/state/news'
import { noticeLine } from '@/state/notices'
import { moveBlock } from '@/ui/profile-editor'

const notice = (kind: string, data: Record<string, unknown>): Notice => ({ id: 1, kind, data, read: false, at: 0 })
const ref = String(PILOTS[0]?.id)

describe('avisos', () => {
  it('leva cada assunto para a tela certa, com a carta quando existe', () => {
    expect(noticeLine(notice('superado', { kind: 'piloto', ref, level: 2, price: 90 }))).toMatchObject({ topic: 'leiloes', href: '/leiloes/', values: { price: 90 }, card: { ref, level: 2 } })
    expect(noticeLine(notice('proposta', { name: 'Ana' }))).toMatchObject({ topic: 'trocas', values: { name: 'Ana' }, card: null })
    expect(noticeLine(notice('medalha', { medals: ['cartas-bronze', 'inventada', 'cartas-prata'] }))?.item?.pt).toBe('Colecionador (Prata)')
    for (const kind of ['sugestao-aprovada', 'sugestao-recusada']) expect(noticeLine(notice(kind, { name: 'Neji Hyuuga' }))).toMatchObject({ topic: 'comite', href: '/comite/', item: { pt: 'Neji Hyuuga' } })
  })
  it('ignora tipos, cartas e medalhas desconhecidos', () => {
    expect(noticeLine(notice('toString', {}))).toBeNull()
    expect(noticeLine(notice('venceu', { kind: 'piloto', ref: '1', name: 'Ana' }))).toBeNull()
    expect(noticeLine(notice('medalha', { medals: ['inventada'] }))).toBeNull()
  })
})

describe('mural de aberturas', () => {
  const entry = (data: Record<string, unknown>) => ({ kind: 'pacote', player: 'Ana', data, at: 0 }) as FeedEntry
  it('junta os pacotes iguais e guarda as cartas conhecidas', () => {
    const packs = [{ kind: 'piloto', pack: 'geral' }, { kind: 'piloto', pack: 'geral' }, { kind: 'peca', pack: 'ataque' }]
    const opened = entry({ packs, items: [{ kind: 'piloto', ref, level: 1 }, { kind: 'piloto', ref: '1' }, null] })
    expect(newsLine(opened)?.item).toEqual({ pt: '2× Multiverso, Caixa de ataque', en: '2× Multiverse, Attack box' })
    expect(openedIn(opened).cards).toHaveLength(1)
  })
  it('sem pacote conhecido ou sem cartas, não vira notícia', () => {
    expect(newsLine(entry({ packs: [{ kind: 'piloto', pack: 'xyz' }], items: [{ kind: 'piloto', ref }] }))).toBeNull()
    expect(newsLine(entry({}))).toBeNull()
  })
})

describe('lances prontos', () => {
  it('sobem do mínimo, sem repetir nem passar do limite', () => {
    expect(readyBids({ price: 1000, startPrice: 10 }).map(({ amount }) => amount)).toEqual([1050, 1208, 1470])
    expect(readyBids({ price: null, startPrice: 1 }).map(({ amount }) => amount)).toEqual([1, 2])
    expect(readyBids({ price: null, startPrice: RULES.auctionMaxPrice })).toHaveLength(1)
  })
})

describe('dados dos sistemas novos', () => {
  it('ids não se repetem e as metas das medalhas sobem', () => {
    for (const list of [MEDALS, COSMETICS, POSTS, CANDIDATES]) expect(new Set(list.map(({ id }) => id)).size).toBe(list.length)
    for (const { goals } of Object.values(MEDAL_GROUPS)) expect([...goals].sort((a, b) => a - b)).toEqual(goals)
  })
  it('candidatos do comitê ainda não estão no jogo e usam a imagem oficial', () => {
    for (const { id, image } of CANDIDATES) {
      expect(PILOT_BY_ID.has(id)).toBe(false)
      expect(image).toMatch(/^https:\/\/s4\.anilist\.co\//)
    }
  })
  it('mover um bloco do perfil não perde nenhum', () => {
    expect(moveBlock(['vitrine', 'robo', 'medalhas', 'numeros'], 'numeros', 0)).toEqual(['numeros', 'vitrine', 'robo', 'medalhas'])
    expect(moveBlock(['vitrine', 'robo'], 'vitrine', 9)).toEqual(['robo', 'vitrine'])
  })
})
