'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Particles } from '@/render/vfx/particles'

const MAX_DENSITY = 2
/** Quadro atrasado é compensado em passos curtos; aba escondida por muito tempo, não. */
const STEP = 1 / 30
const MAX_DELAY = 0.5

/** Liga um canvas do tamanho do elemento às partículas e desenha enquanto a tela existir. */
export function useParticles() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const particles = useMemo(() => new Particles(), [])

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    let frame = 0
    let last = performance.now()
    let blank = true
    const fit = () => {
      const density = Math.min(window.devicePixelRatio || 1, MAX_DENSITY)
      element.width = Math.round(element.clientWidth * density)
      element.height = Math.round(element.clientHeight * density)
      context.setTransform(density, 0, 0, density, 0, 0)
    }
    const paint = (now: number) => {
      let left = Math.min(MAX_DELAY, (now - last) / 1000)
      last = now
      while (left > 0) {
        particles.step(Math.min(STEP, left))
        left -= STEP
      }
      if (!particles.idle || !blank) {
        context.clearRect(0, 0, element.clientWidth, element.clientHeight)
        particles.draw(context)
        blank = particles.idle
      }
      frame = requestAnimationFrame(paint)
    }
    let width = element.clientWidth
    const watcher = new ResizeObserver(() => {
      // As cartas mudaram de lugar: o efeito antigo ficaria solto na tela.
      if (element.clientWidth !== width) particles.clear()
      width = element.clientWidth
      fit()
    })
    watcher.observe(element)
    fit()
    frame = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      particles.clear()
    }
  }, [particles])

  return { canvas, particles }
}
