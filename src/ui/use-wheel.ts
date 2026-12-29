'use client'

import { useCallback, useEffect, useRef } from 'react'
import { play } from '@/audio/engine'
import { peg, spin } from '@/audio/rewards'
import { useReducedMotion } from '@/state/preferences'
import { SLICE } from './wheel-art'

const SPIN_MS = 4600
const TURNS = 6
/** Duas batidas de pino mais perto do que isto viram zumbido. */
const PEG_GAP = 42
/** Embala rápido e gasta a maior parte do tempo freando. */
const ease = (share: number) => 1 - (1 - share) ** 3.6

/** Gira a roda até a fatia pedida, batendo a lingueta em cada pino. O ângulo fica guardado para a próxima volta. */
export function useWheel() {
  const calm = useReducedMotion()
  const wheel = useRef<SVGGElement>(null)
  const angle = useRef(0)
  const frame = useRef(0)
  const finish = useRef<(() => void) | null>(null)

  const turnTo = useCallback((degrees: number) => {
    angle.current = degrees
    if (wheel.current) wheel.current.style.transform = `rotate(${degrees}deg)`
  }, [])

  const stop = useCallback(() => finish.current?.(), [])
  useEffect(() => () => finish.current?.(), [])

  const spinTo = useCallback(
    (slice: number) =>
      new Promise<void>((resolve) => {
        const from = angle.current % 360
        // Para fora do centro da fatia, sem chegar perto da borda.
        const drift = (Math.random() - 0.5) * SLICE * 0.6
        const target = TURNS * 360 - slice * SLICE + drift
        const done = () => {
          cancelAnimationFrame(frame.current)
          finish.current = null
          turnTo(target)
          resolve()
        }
        finish.current = done
        if (calm) return done()
        play(spin)
        const began = performance.now()
        let pin = Math.floor(from / SLICE + 0.5)
        let last = 0
        const step = (now: number) => {
          const share = Math.min(1, Math.max(0, now - began) / SPIN_MS)
          const degrees = from + (target - from) * ease(share)
          turnTo(degrees)
          const passed = Math.floor(degrees / SLICE + 0.5)
          if (passed !== pin && now - last > PEG_GAP) {
            play(peg)
            last = now
          }
          pin = passed
          if (share < 1) frame.current = requestAnimationFrame(step)
          else done()
        }
        frame.current = requestAnimationFrame(step)
      }),
    [calm, turnTo],
  )
  return { wheel, spinTo, stop }
}
