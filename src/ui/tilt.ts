import type { PointerEvent } from 'react'

const MAX_DEGREES = 11

/** Inclina a carta na direção do cursor e leva o reflexo junto. Direto no estilo, sem redesenhar a tela. No toque, não faz nada. */
export const TILT = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height))
    const { style } = card
    style.setProperty('--tilt-x', `${((0.5 - y) * 2 * MAX_DEGREES).toFixed(1)}deg`)
    style.setProperty('--tilt-y', `${((x - 0.5) * 2 * MAX_DEGREES).toFixed(1)}deg`)
    style.setProperty('--shine-x', `${(x * 100).toFixed(0)}%`)
    style.setProperty('--shine-y', `${(y * 100).toFixed(0)}%`)
    style.setProperty('--shine', '1')
    style.setProperty('--lift', '-4px')
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    for (const name of ['--tilt-x', '--tilt-y', '--shine', '--lift']) event.currentTarget.style.removeProperty(name)
  },
}
