'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { play } from '@/audio/engine'
import { jackpot, pip } from '@/audio/rewards'
import { useReducedMotion } from '@/state/preferences'
import { useParticles } from './use-particles'

const CREAM = '#FFF0D2'
const FLY = 420
/** Tempo entre um e outro. Com muitos, apertam para a fila não passar de um segundo. */
export const gapOf = (count: number) => Math.min(230, 1000 / Math.max(1, count))
/** A esfera cheia segura o fôlego antes de estourar. */
const HOLD = 380
const BREAK = 420

export type RewardPhase = 'juntar' | 'romper' | 'fim'

/** Conduz a cena de recompensa: cada coisa que chega faz a esfera crescer; cheia, ela estoura. */
export function useReward(count: number, color: string, stage: RefObject<HTMLElement | null>, orb: RefObject<HTMLElement | null>) {
  const calm = useReducedMotion()
  const front = useParticles()
  const back = useParticles()
  const [ahead, behind] = [front.particles, back.particles]
  const [phase, setPhase] = useState<RewardPhase>(() => (calm ? 'fim' : 'juntar'))
  const [arrived, setArrived] = useState(0)
  const timers = useRef<number[]>([])
  const script = useRef({ count, color })

  useEffect(() => {
    if (calm) return
    const { count: total, color: main } = script.current
    const list = timers.current
    const center = () => {
      const box = orb.current?.getBoundingClientRect()
      return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    }
    const later = (at: number, run: () => void) => list.push(window.setTimeout(run, at))
    const gap = gapOf(total)
    for (let index = 0; index < total; index += 1) {
      later(index * gap + FLY, () => {
        const { x, y } = center()
        play(pip(index))
        ahead.burst(x, y, [main, CREAM], 9, 420)
        behind.ring(x, y, main, 90 + index * 14)
        setArrived(index + 1)
      })
    }
    const full = (total - 1) * gap + FLY + HOLD
    later(full, () => {
      const { x, y } = center()
      play(jackpot)
      behind.ring(x, y, CREAM, 460)
      behind.ring(x, y, main, 280, 0.4)
      behind.shine(x, y, main, 540, 1.1)
      ahead.burst(x, y, [main, CREAM, '#FFC01C', '#53FFDF'], 70, 1000)
      stage.current?.animate(
        [0, -9, 7, -5, 3, 0].map((shift) => ({ transform: `translate(${shift}px, ${shift * 0.6}px)` })),
        { duration: 360 },
      )
      setPhase('romper')
    })
    later(full + BREAK, () => setPhase('fim'))
    return () => list.splice(0).forEach((timer) => window.clearTimeout(timer))
  }, [ahead, behind, calm, orb, stage])

  const skip = useCallback(() => {
    timers.current.splice(0).forEach((timer) => window.clearTimeout(timer))
    ahead.clear()
    behind.clear()
    play(jackpot)
    setPhase('fim')
  }, [ahead, behind])

  return { phase, arrived, skip, front: front.canvas, back: back.canvas }
}
