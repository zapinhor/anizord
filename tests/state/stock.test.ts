import { describe, expect, it } from 'vitest'
import type { PackRef } from '@/data/packs'
import type { Stock } from '@/net/types'
import { autoQueue, leftOf, packKey, sortStock, stockTotal, trimQueue } from '@/state/stock'

const packs: Stock[] = [
  { kind: 'peca', pack: 'geral', count: 4 },
  { kind: 'piloto', pack: 'magia', count: 1 },
  { kind: 'piloto', pack: 'geral', count: 2 },
]
const keys = (refs: readonly PackRef[]) => refs.map(packKey)

describe('universos e caixas guardados', () => {
  it('aparecem na ordem da loja, sem o que esta versão não conhece', () => {
    expect(keys(sortStock([...packs, { kind: 'piloto', pack: 'futuro', count: 1 } as unknown as Stock]))).toEqual(['piloto:geral', 'piloto:magia', 'peca:geral'])
    expect(stockTotal(packs)).toBe(7)
  })

  it('sem escolha, a fila mistura o que houver e nunca pega mais do que existe', () => {
    expect(keys(autoQueue(packs))).toEqual(['piloto:geral', 'piloto:geral', 'piloto:magia', 'peca:geral', 'peca:geral'])
    expect(keys(autoQueue([{ kind: 'peca', pack: 'defesa', count: 2 }]))).toEqual(['peca:defesa', 'peca:defesa'])
    expect(autoQueue([])).toEqual([])
  })

  it('a fila perde o que já foi aberto em outro lugar', () => {
    const magic: PackRef = { kind: 'piloto', pack: 'magia' }
    const box: PackRef = { kind: 'peca', pack: 'geral' }
    expect(leftOf(packs, [box, box], box)).toBe(2)
    expect(trimQueue(packs, [magic, magic, box])).toEqual([magic, box])
  })
})
