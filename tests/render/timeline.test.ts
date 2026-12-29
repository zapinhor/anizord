import { describe, expect, it } from 'vitest'
import { WEAPONS } from '@/data/weapons'
import { simulateBattle } from '@/game/battle/simulate'
import { randomBuild } from '@/game/random-build'
import { createRng } from '@/game/rng'
import { poseAt, winnerPose } from '@/render/battle/pose'
import { buildTimeline, halfWidthAt, hudAt, lastAt, positionAt, SIDES } from '@/render/battle/timeline'

const rng = createRng(12)
const FIGHTS = Array.from({ length: 30 }, (_, seed) => buildTimeline(simulateBattle(randomBuild(rng), randomBuild(rng), seed)))

describe('linha do tempo da luta', () => {
  it('acha o último item que já começou', () => {
    const list = [1, 4, 4, 9]
    expect([0, 1, 5, 99].map((tick) => lastAt(list, tick, (at) => at))).toEqual([undefined, 1, 4, 9])
  })

  it('anda sem saltos e termina onde a simulação terminou', () => {
    for (const { sides, end } of FIGHTS) {
      for (const side of SIDES) {
        let before = positionAt(sides[side], 0).x
        for (let tick = 0.5; tick <= end.tick; tick += 0.5) {
          const { x } = positionAt(sides[side], tick)
          expect(Math.abs(x - before)).toBeLessThan(0.35)
          before = x
        }
        expect(before).toBeCloseTo(end.x[side], 1)
      }
    }
  })

  it('mostra a vida que a simulação calculou', () => {
    for (const { sides, start, end } of FIGHTS) {
      for (const side of SIDES) {
        expect(hudAt(sides[side], 0).hp).toBe(start.robots[side].maxHp)
        expect(hudAt(sides[side], end.tick).hp).toBe(end.hp[side])
      }
    }
  })

  it('liga cada acerto à arma que o causou', () => {
    for (const { events, sides, start } of FIGHTS) {
      for (const hit of events) {
        if (hit.type !== 'hit') continue
        const { uses, contacts, swings } = sides[hit.side]
        if (hit.source === 'fusao') expect(swings.some(({ beats }) => beats.includes(hit.tick))).toBe(true)
        // Escudo que devolve e turbina que tromba ferem sem disparar.
        else if (hit.source !== 'tronco' && WEAPONS[start.robots[hit.side].weapons[hit.source]!.id].motion !== 'passiva') expect(contacts[hit.source].includes(hit.tick) || uses[hit.source].some(({ landed }) => landed.includes(hit.tick))).toBe(true)
      }
    }
  })

  it('deita quem capotou e levanta no fim', () => {
    const falls = FIGHTS.flatMap(({ sides }) => SIDES.flatMap((side) => sides[side].status.filter(({ status, from, to }) => status === 'derrubado' && to - from > 15).map((fall) => ({ track: sides[side], fall }))))
    expect(falls.length).toBeGreaterThan(0)
    for (const { track, fall } of falls) {
      expect(poseAt(track, fall.from + 7, 0).lean).toBeLessThan(-70)
      expect(Math.abs(poseAt(track, fall.to - 0.01, 0).lean)).toBeLessThan(5)
    }
  })

  it('fecha a arena na hora marcada', () => {
    const long = FIGHTS.find(({ shrink }) => shrink)
    if (!long?.shrink) throw new Error('Nenhuma luta longa na amostra')
    expect(halfWidthAt(long, 100)).toBe(long.start.halfWidth)
    expect(halfWidthAt(long, long.shrink.untilTick + 5)).toBe(long.shrink.toHalfWidth)
  })

  it('sempre devolve poses finitas e sem trancos grandes', () => {
    for (const { sides, end, start } of FIGHTS.slice(0, 10)) {
      for (const side of SIDES) {
        for (let tick = 0; tick <= end.tick; tick += 0.5) {
          const pose = poseAt(sides[side], tick, 0, start.robots[side].weapons)
          const values = [pose.forward, pose.up, pose.lean, ...Object.values(pose.joints)]
          expect(values.every(Number.isFinite)).toBe(true)
          expect(Math.abs(pose.joints.tronco ?? 0)).toBeLessThan(75)
        }
        const last = poseAt(sides[side], end.tick, 0)
        expect(winnerPose(last, 60).joints.ombroDireito).toBeCloseTo(-112, 0)
      }
    }
  })
})
