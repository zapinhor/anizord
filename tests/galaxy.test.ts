import { describe, expect, it } from 'vitest'
import { PILOT_PACKS } from '@/data/packs'
import { galaxySvg, skySvg } from '@/render/galaxy'

describe('galáxias', () => {
  it.each(PILOT_PACKS.map(({ id }) => id))('%s: desenho sem número quebrado e igual toda vez', (id) => {
    for (const draw of [galaxySvg, skySvg]) {
      expect(draw(id)).toBe(draw(id))
      expect(draw(id)).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('cada universo tem a sua', () => {
    expect(new Set(PILOT_PACKS.map(({ id }) => galaxySvg(id))).size).toBe(PILOT_PACKS.length)
  })
})
