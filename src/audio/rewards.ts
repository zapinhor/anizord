import { sparkle, thump, type Sound } from './sounds'

const SCALE = [587.33, 659.26, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98]
const note = (step: number) => (SCALE[step % SCALE.length] ?? 587.33) * 2 ** Math.floor(step / SCALE.length)

/** Algo entrou na esfera: cada um soa mais agudo que o anterior. */
export const pip =
  (step: number): Sound =>
  (kit) => {
    kit.tone({ freq: note(step), length: 0.22, gain: 0.08 })
    kit.tone({ freq: note(step) * 2, length: 0.12, gain: 0.03, type: 'sine' })
    kit.hiss({ length: 0.05, gain: 0.05, filter: 'bandpass', freq: 1800 + step * 260, q: 2 })
  }

/** A esfera estoura: baque, acorde aberto e moedas caindo por um segundo. */
export const jackpot: Sound = (kit) => {
  thump(kit, 0, 0.5)
  ;[293.66, 587.33, 880, 1174.66, 1479.98].forEach((freq, index) => kit.tone({ at: 0.03 + index * 0.05, freq, length: 0.9, gain: 0.07 }))
  for (let index = 0; index < 14; index += 1) kit.tone({ at: 0.32 + index * 0.06, freq: 1760 + (index % 4) * 220, length: 0.07, gain: 0.03, attack: 0.002 })
  sparkle(kit, 12, 0.15, 1)
}

/** Lingueta da roleta batendo num pino. */
export const peg: Sound = (kit) => {
  kit.tone({ freq: 1250, to: 520, length: 0.03, gain: 0.07 })
  kit.hiss({ length: 0.012, gain: 0.05, filter: 'highpass', freq: 3200 })
}

/** Roda que ganha embalo. */
export const spin: Sound = (kit) => {
  kit.hiss({ length: 0.7, gain: 0.08, filter: 'bandpass', freq: 400, to: 2600, attack: 0.25 })
  thump(kit, 0, 0.22)
}

/** Nada saiu: três notas que murcham. */
export const deflate: Sound = (kit) => {
  ;[440, 392, 311.13].forEach((freq, index) => kit.tone({ at: index * 0.16, freq, to: freq * 0.94, length: 0.26, gain: 0.07 }))
}

/** Carta que entra ou sai de um lugar do posto. */
export const latch: Sound = (kit) => {
  kit.hiss({ length: 0.06, gain: 0.07, filter: 'bandpass', freq: 900, to: 2600, attack: 0.02 })
  thump(kit, 0.05, 0.18)
}

/** Voto que cai na urna. */
export const ballot: Sound = (kit) => {
  kit.hiss({ length: 0.12, gain: 0.07, filter: 'bandpass', freq: 2600, to: 900, attack: 0.03 })
  thump(kit, 0.1, 0.22)
  kit.tone({ at: 0.14, freq: 880, length: 0.24, gain: 0.06 })
}
