import { describe, expect, it } from 'vitest'
import { PILOTS } from '@/data/pilots'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { Item } from '@/net/types'
import { draftBuild, isSameDraft, issuesOf, NAME_RULE, placePart, placePilot, type Draft } from '@/state/draft'

const item = (id: string, kind: Item['kind'], ref: string, level = 1): Item => ({ id, kind, ref, level, bound: false, locked: false, busy: null })
const cheap = PILOTS.filter(({ rarity }) => rarity === 'comum').slice(0, 6)
const pilots = cheap.map((pilot, index) => item(`p${index}`, 'piloto', String(pilot.id)))
const parts = SLOT_IDS.map((slot) => item(`m-${slot}`, 'peca', `farol:${slot}`))
const copy = item('copia', 'piloto', pilots[1]?.ref ?? '', 3)
const spare = item('outra', 'peca', 'curinga:cabeca', 2)
const items = [...pilots, ...parts, copy, spare]
const draft: Draft = { name: 'Teste', slots: Object.fromEntries(SLOT_IDS.map((slot, index) => [slot, { pilot: `p${index}`, part: `m-${slot}` }])) }
const pilotsOf = ({ slots }: Draft) => SLOT_IDS.map((slot: SlotId) => slots[slot]?.pilot)

describe('montagem na Oficina', () => {
  it('põe um piloto de fora', () => expect(pilotsOf(placePilot(draft, items, 'cabeca', 'p5'))).toEqual(['p5', 'p1', 'p2', 'p3', 'p4']))
  it('troca dois pilotos de lugar', () => expect(pilotsOf(placePilot(draft, items, 'cabeca', 'p3'))).toEqual(['p3', 'p1', 'p2', 'p0', 'p4']))
  it('nunca deixa o mesmo personagem em dois lugares', () => {
    const next = placePilot(draft, items, 'cabeca', 'copia')
    expect(pilotsOf(next)).toEqual(['copia', 'p0', 'p2', 'p3', 'p4'])
    expect(issuesOf(draftBuild(next, items))).toEqual([])
  })
  it('sobe o nível no mesmo encaixe com uma cópia', () => expect(pilotsOf(placePilot(draft, items, 'tronco', 'copia'))).toEqual(['p0', 'copia', 'p2', 'p3', 'p4']))
  it('troca a peça', () => expect(draftBuild(placePart(draft, 'cabeca', 'outra'), items)?.parts.cabeca).toEqual({ set: 'curinga', level: 2 }))
  it('não monta com item que sumiu', () => expect(draftBuild(draft, items.slice(1))).toBeNull())
  it('percebe mudanças', () => {
    expect(isSameDraft(draft, { ...draft, name: ' Teste ' })).toBe(true)
    expect(isSameDraft(draft, placePart(draft, 'cabeca', 'outra'))).toBe(false)
  })
  it('usa a mesma regra de nome do banco', () => {
    const rule = new RegExp(`^${NAME_RULE}$`)
    expect(["Zé d'Água 2", 'Mecha-X'].every((name) => rule.test(name))).toBe(true)
    expect(['a', '<b>oi</b>', 'x'.repeat(25)].some((name) => rule.test(name))).toBe(false)
  })
})
