import { describe, expect, it } from 'vitest'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { FRAME, LAYERS } from '@/render/frame'
import { boundsOf, drawJoint, partSvg, robotSvg, wholeSet } from '@/render/svg'

describe('desenho dos mechas', () => {
  it.each(SET_IDS)('%s desenha as doze camadas dentro do quadro', (set) => {
    for (const { joint } of LAYERS) {
      const ops = drawJoint(set, joint)
      expect(ops.length, joint).toBeGreaterThan(0)
      const [left, top, right, bottom] = boundsOf(ops)
      expect(left, joint).toBeGreaterThanOrEqual(0)
      expect(top, joint).toBeGreaterThanOrEqual(0)
      expect(right, joint).toBeLessThanOrEqual(FRAME)
      expect(bottom, joint).toBeLessThanOrEqual(FRAME)
      for (const [color, path] of ops) {
        expect(color).toMatch(/^#[0-9A-F]{6}$/i)
        expect(path).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
  })

  it('toda peça tem camada no robô', () => {
    expect(new Set(LAYERS.map(({ slot }) => slot))).toEqual(new Set(SLOT_IDS))
  })

  it('cada peça muda de forma, e não só de cor, de um set para outro', () => {
    const shape = (svg: string) => svg.replace(/#[0-9A-F]{6}/gi, '')
    for (const slot of SLOT_IDS) expect(new Set(SET_IDS.map((set) => shape(partSvg(set, slot)))).size).toBe(SET_IDS.length)
  })

  it('o robô misturado usa as peças de cada set', () => {
    const mixed = { ...wholeSet('guardiao'), cabeca: 'curinga' } as const
    expect(robotSvg(mixed)).not.toBe(robotSvg(wholeSet('guardiao')))
  })
})
