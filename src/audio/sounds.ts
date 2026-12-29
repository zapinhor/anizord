import type { RarityId } from '@/data/rarities'
import type { Kit } from './kit'

export type Sound = (kit: Kit) => void

const D5 = 587.33
const A5 = 880
const B5 = 987.77
const D6 = 1174.66
const E6 = 1318.51
const F6 = 1479.98
const A6 = 1760
const D7 = 2349.32

/** Faíscas agudas em momentos e alturas ao acaso. */
export function sparkle(kit: Kit, count: number, from: number, spread: number): void {
  for (let index = 0; index < count; index += 1) {
    kit.tone({ at: from + Math.random() * spread, freq: 3000 + Math.random() * 4200, length: 0.09, gain: 0.018, type: 'sine', attack: 0.002 })
  }
}

export function thump(kit: Kit, at: number, gain: number): void {
  kit.tone({ at, freq: 165, to: 41, length: 0.42, gain, type: 'sine', attack: 0.003 })
  kit.hiss({ at, length: 0.16, gain: gain * 0.45, filter: 'lowpass', freq: 1500, to: 180 })
}

/** Metal batendo: notas que não combinam entre si e somem em tempos diferentes. */
function metal(kit: Kit, at: number, gain: number): void {
  ;[417, 1083, 1721, 2689].forEach((freq, index) => kit.tone({ at, freq, length: 0.5 / (index + 1) + 0.1, gain: gain / (index + 1), type: 'sine', attack: 0.002 }))
}

/** Trava mecânica curta: o som de todo botão. */
export const click: Sound = (kit) => {
  kit.tone({ freq: 720, to: 240, length: 0.035, gain: 0.09 })
  kit.hiss({ length: 0.014, gain: 0.05, filter: 'highpass', freq: 2600 })
}

/** Moedas: catraca e três notas subindo. */
export const coins: Sound = (kit) => {
  for (let index = 0; index < 4; index += 1) kit.hiss({ at: index * 0.045, length: 0.02, gain: 0.05, filter: 'bandpass', freq: 3400 + index * 500, q: 2 })
  ;[A5, D6, F6].forEach((freq, index) => kit.tone({ at: 0.2 + index * 0.07, freq, length: 0.32, gain: 0.07 }))
}

/** Compra: cinco tiques de catraca e a gaveta do caixa em três notas. */
export const purchase: Sound = (kit) => {
  for (let index = 0; index < 5; index += 1) {
    kit.hiss({ at: index * 0.06, length: 0.018, gain: 0.06, filter: 'bandpass', freq: 2600 + index * 380, q: 3 })
    kit.tone({ at: index * 0.06, freq: 900 + index * 90, to: 500, length: 0.02, gain: 0.04 })
  }
  ;[D5, A5, D6].forEach((freq, index) => kit.tone({ at: 0.34 + index * 0.08, freq, length: 0.36, gain: 0.08 }))
}

/** Caixa caindo na mesa. */
export const drop: Sound = (kit) => {
  kit.hiss({ length: 0.3, gain: 0.07, filter: 'bandpass', freq: 2400, to: 500, attack: 0.14 })
  thump(kit, 0.27, 0.28)
}

export const charge =
  (seconds: number): Sound =>
  (kit) => {
    kit.engine(seconds, 0.11)
    kit.hiss({ length: seconds, gain: 0.05, filter: 'highpass', freq: 900, to: 5200, attack: seconds * 0.9 })
  }

const hit = (kit: Kit) => {
  thump(kit, 0, 0.55)
  ;[D5 / 2, A5 / 2, D5, E6 / 2].forEach((freq, index) => kit.tone({ at: 0.03 + index * 0.02, freq, length: 0.85, gain: 0.07 }))
}

/** Galáxia nascendo de um ponto: sopro que abre e notas de vidro. */
export const warp: Sound = (kit) => {
  kit.hiss({ length: 0.55, gain: 0.08, filter: 'bandpass', freq: 300, to: 3600, q: 1.6, attack: 0.3 })
  kit.tone({ freq: 90, to: 330, length: 0.5, gain: 0.12, type: 'sine', attack: 0.2 })
  ;[A5, E6, A6].forEach((freq, index) => kit.tone({ at: 0.32 + index * 0.06, freq, length: 0.4, gain: 0.035, type: 'sine' }))
}

/** Big bang: o baque, um trovão que desce e estrelas para todo lado. */
export const bang: Sound = (kit) => {
  hit(kit)
  kit.tone({ freq: 70, to: 28, length: 1.1, gain: 0.4, type: 'sine', attack: 0.004 })
  kit.hiss({ length: 0.9, gain: 0.16, filter: 'lowpass', freq: 2600, to: 120 })
  sparkle(kit, 14, 0.1, 0.8)
}

/** Tampa de caixa voando. */
export const clang: Sound = (kit) => {
  hit(kit)
  metal(kit, 0, 0.16)
  sparkle(kit, 5, 0.15, 0.4)
}

/** Duas cópias virando uma. */
export const merge: Sound = (kit) => {
  hit(kit)
  metal(kit, 0.05, 0.08)
  sparkle(kit, 10, 0.15, 0.6)
}

/** Duas mãos de cartas chegando, uma de cada lado. */
export const hands: Sound = (kit) => {
  for (const at of [0, 0.12]) kit.hiss({ at, length: 0.34, gain: 0.08, filter: 'bandpass', freq: 700, to: 2800, attack: 0.16 })
  thump(kit, 0.3, 0.2)
  thump(kit, 0.42, 0.24)
}

/** Cartas girando: o motor da carga com sopros cada vez mais juntos. */
export const orbit =
  (seconds: number): Sound =>
  (kit) => {
    kit.engine(seconds, 0.08)
    let gap = seconds * 0.24
    for (let at = 0; at < seconds - 0.05; at += gap, gap *= 0.8) {
      const length = Math.min(Math.max(gap, 0.06), seconds - at)
      kit.hiss({ at, length, gain: 0.05 + (at / seconds) * 0.05, filter: 'bandpass', freq: 600 + (at / seconds) * 1400, to: 3000, attack: length / 2 })
      if (gap < 0.06) gap = 0.075
    }
  }

/** Aperto de mão de robô: dois metais, um de cada jogador, e o acorde de negócio fechado. */
export const swap: Sound = (kit) => {
  hit(kit)
  metal(kit, 0, 0.12)
  metal(kit, 0.13, 0.12)
  ;[A5, D6, F6, A6].forEach((freq, index) => kit.tone({ at: 0.24 + index * 0.06, freq, length: 0.5, gain: 0.06 }))
  sparkle(kit, 8, 0.25, 0.5)
}

export const deal =
  (count: number): Sound =>
  (kit) => {
    for (let index = 0; index < count; index += 1) kit.hiss({ at: index * 0.09, length: 0.09, gain: 0.06, filter: 'bandpass', freq: 1300 + index * 260, to: 3400, attack: 0.03 })
  }

const flip = (kit: Kit) => kit.hiss({ length: 0.07, gain: 0.07, filter: 'bandpass', freq: 2200, to: 4200, attack: 0.02 })

/** Quanto mais rara a carta, mais notas e mais faíscas. */
export const FLIP: Readonly<Record<RarityId, Sound>> = {
  comum: (kit) => {
    flip(kit)
    kit.tone({ at: 0.05, freq: D5, length: 0.22, gain: 0.07 })
  },
  raro: (kit) => {
    flip(kit)
    ;[D5, A5].forEach((freq, index) => kit.tone({ at: 0.05 + index * 0.07, freq, length: 0.34, gain: 0.08 }))
    sparkle(kit, 3, 0.15, 0.2)
  },
  epico: (kit) => {
    flip(kit)
    thump(kit, 0.04, 0.3)
    ;[D5, A5, B5, E6].forEach((freq, index) => kit.tone({ at: 0.05 + index * 0.07, freq, length: 0.55, gain: 0.08 }))
    sparkle(kit, 9, 0.2, 0.5)
  },
  lendario: (kit) => {
    flip(kit)
    thump(kit, 0.04, 0.55)
    thump(kit, 0.4, 0.3)
    ;[D5, A5, D6, F6, A6, D7].forEach((freq, index) => {
      kit.tone({ at: 0.05 + index * 0.085, freq, length: 1.1 - index * 0.08, gain: 0.075 })
      kit.tone({ at: 0.05 + index * 0.085, freq: freq / 2, length: 0.5, gain: 0.022, type: 'sawtooth', attack: 0.02 })
    })
    sparkle(kit, 18, 0.3, 1)
  },
}
