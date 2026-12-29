import { isSoundOn } from '@/state/sound'
import { Kit } from './kit'
import type { Sound } from './sounds'

let shared: { readonly context: AudioContext; readonly out: AudioNode } | null = null

/** Uma saída só para o jogo todo, com um limitador para dois sons juntos não estourarem. */
function output(): { readonly context: AudioContext; readonly out: AudioNode } | null {
  if (shared) return shared
  if (typeof AudioContext === 'undefined') return null
  const context = new AudioContext()
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 12
  limiter.connect(context.destination)
  shared = { context, out: limiter }
  return shared
}

const NOTHING = () => undefined

/** Toca o efeito e devolve como interromper. Com o som desligado ou sem áudio, não faz nada. */
export function play(sound: Sound): () => void {
  if (!isSoundOn()) return NOTHING
  try {
    const target = output()
    if (!target) return NOTHING
    const { context, out } = target
    // O navegador só libera áudio depois de um toque. Antes disso, o som se perde sem erro.
    if (context.state === 'suspended') void context.resume().catch(NOTHING)
    const bus = context.createGain()
    bus.connect(out)
    sound(new Kit(context, bus))
    return () => {
      bus.gain.setTargetAtTime(0, context.currentTime, 0.015)
      window.setTimeout(() => bus.disconnect(), 120)
    }
  } catch {
    // Som é enfeite: se o aparelho recusar, o jogo segue mudo.
    return NOTHING
  }
}
