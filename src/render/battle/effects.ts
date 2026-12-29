import type { ClassId } from '@/data/classes'
import { classOf } from '@/data/classes'
import type { Side } from '@/game/battle/events'
import type { GameText } from '@/data/text'
import { BLOCKED, EVADES, KNOCKOUT, SOUNDS } from '@/i18n/battle'
import { CREAM, ENERGY, INK } from '../palette'
import { otherSide, type Timeline } from './timeline'

/** Cor chapada de cada poder, só nos efeitos. */
export const POWER_COLORS: Readonly<Record<ClassId, string>> = {
  ataque: '#FF5924',
  velocidade: '#FFC01C',
  laser: '#FF7468',
  magia: '#BB8CFF',
  maldicao: '#86B133',
  cura: '#7FE59A',
  resistencia: '#6DB2FF',
  caos: '#FF93D2',
}

/** Um efeito com começo e duração. Desenhar depende só do momento, então dá para pular a luta. */
export interface Effect {
  readonly kind: 'estouro' | 'texto' | 'feixe' | 'onda' | 'pingo' | 'cruz' | 'poeira'
  readonly tick: number
  readonly length: number
  /** Robô em volta do qual o efeito aparece. */
  readonly side: Side
  readonly color: string
  /** 0 a 1: tamanho do estouro ou do texto. */
  readonly size: number
  readonly text?: GameText
  /** Número fixo por efeito, para variar posição e forma sem sorteio. */
  readonly seed: number
}

const number = (value: number, sign = ''): GameText => ({ pt: `${sign}${value}`, en: `${sign}${value}` })

export function effectsOf({ events, start, end, sides }: Timeline): Effect[] {
  const effects: Effect[] = []
  const add = (effect: Omit<Effect, 'seed'>) => effects.push({ ...effect, seed: effects.length * 0.618 })
  const powerOf = (side: Side, source: string) => classOf(start.robots[side].pilots[source === 'fusao' ? 'tronco' : (source as 'tronco')])

  for (const event of events) {
    const { tick } = event
    if (event.type === 'hit') {
      const target = otherSide(event.side)
      const share = event.damage / start.robots[target].maxHp
      const power = powerOf(event.side, event.source)
      const fusion = event.source === 'fusao'
      const sounds = SOUNDS[power]
      const size = fusion ? 1 : Math.min(0.85, 0.2 + share * 7)
      add({ kind: 'estouro', tick, length: fusion ? 22 : 13, side: target, color: event.blocked ? CREAM : POWER_COLORS[power], size, text: event.blocked ? BLOCKED : share > 0.035 || fusion ? sounds[tick % sounds.length] : undefined })
      add({ kind: 'texto', tick, length: share > 0.05 ? 24 : 15, side: target, color: CREAM, size: Math.min(1, 0.45 + share * 5), text: number(event.damage) })
    } else if (event.type === 'evade') {
      add({ kind: 'texto', tick, length: 22, side: event.reason === 'esquivou' ? otherSide(event.side) : event.side, color: CREAM, size: 0.4, text: EVADES[event.reason] })
    } else if (event.type === 'curse') {
      add({ kind: 'pingo', tick, length: 14, side: event.side, color: POWER_COLORS.maldicao, size: 0.4 })
      if (event.damage >= 5) add({ kind: 'texto', tick, length: 13, side: event.side, color: '#CFE860', size: 0.3, text: number(event.damage) })
    } else if (event.type === 'heal' && event.amount >= 5) {
      add({ kind: 'cruz', tick, length: 20, side: event.side, color: POWER_COLORS.cura, size: 0.5 })
      add({ kind: 'texto', tick, length: 22, side: event.side, color: POWER_COLORS.cura, size: 0.4, text: number(event.amount, '+') })
    } else if (event.type === 'arena') {
      add({ kind: 'poeira', tick, length: 12, side: event.side, color: CREAM, size: 0.5 })
      add({ kind: 'texto', tick, length: 16, side: event.side, color: '#FF9D85', size: 0.36, text: number(event.damage) })
    }
  }
  for (const side of ['a', 'b'] as const) {
    for (const { beats, ranged, classId, source } of sides[side].swings) {
      if (!ranged || source === 'fusao') continue
      for (const beat of beats) add({ kind: classId === 'laser' ? 'feixe' : 'onda', tick: beat - 4, length: 10, side, color: classId === 'laser' ? ENERGY.light : POWER_COLORS[classId], size: 0.5 })
    }
  }
  const loser = otherSide(end.winner)
  add({ kind: 'estouro', tick: end.tick, length: 26, side: loser, color: '#FFC01C', size: 1, text: KNOCKOUT })
  add({ kind: 'poeira', tick: end.tick + 15, length: 26, side: loser, color: CREAM, size: 1 })
  return effects.sort((a, b) => a.tick - b.tick)
}

export interface EffectPlace {
  readonly x: number
  readonly y: number
  /** Centro do outro robô, alvo de feixes e ondas. */
  readonly targetX: number
  readonly size: number
  readonly font: string
  /** Texto já no idioma da tela. */
  readonly text: string | null
}

function star(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, seed: number): void {
  const points = 12
  pen.beginPath()
  for (let index = 0; index < points * 2; index += 1) {
    const wave = 0.86 + 0.24 * Math.abs(Math.sin(seed * 9 + index * 2.4))
    const reach = radius * (index % 2 === 0 ? wave : 0.6)
    const angle = (index / points) * Math.PI + seed
    pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.86)
  }
  pen.closePath()
}

function lettering(pen: CanvasRenderingContext2D, text: string, x: number, y: number, pixels: number, color: string, font: string, tilt = 0): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(tilt)
  pen.font = `700 ${Math.round(pixels)}px ${font}`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.lineWidth = Math.max(3, pixels * 0.2)
  pen.strokeStyle = INK
  pen.strokeText(text, 0, 0)
  pen.fillStyle = color
  pen.fillText(text, 0, 0)
  pen.restore()
}

const pop = (progress: number) => (progress < 0.18 ? 0.5 + (progress / 0.18) * 0.65 : progress < 0.32 ? 1.15 - ((progress - 0.18) / 0.14) * 0.15 : 1)

/** Desenha um efeito com 0 <= progress <= 1. Formas chapadas com contorno, sem brilho nem transparência. */
export function drawEffect(pen: CanvasRenderingContext2D, effect: Effect, progress: number, place: EffectPlace, calm: boolean): void {
  const { x, y, size, font, text } = place
  const jitter = Math.sin(effect.seed * 40)
  pen.lineJoin = 'round'
  pen.lineCap = 'round'
  pen.strokeStyle = INK
  pen.lineWidth = Math.max(2.5, size * 0.013)
  if (effect.kind === 'texto') {
    const pixels = size * (0.09 + effect.size * 0.11)
    // Palavras ficam acima dos números, para não se atropelarem.
    const base = text && Number.isNaN(Number(text)) ? 0.4 : 0.2
    if (text) lettering(pen, text, x + jitter * size * 0.3 * (base > 0.3 ? 0.3 : 1), y - size * (base + 0.16 * progress), pixels * pop(progress), effect.color, font)
    return
  }
  if (effect.kind === 'estouro') {
    if (calm && !text) return
    const shrink = progress > 0.75 ? 1 - (progress - 0.75) / 0.25 : 1
    const radius = size * (0.13 + 0.26 * effect.size) * pop(progress) * shrink
    if (radius <= 1) return
    const centerX = x + jitter * size * 0.05
    star(pen, centerX, y, radius, effect.seed)
    pen.fillStyle = effect.color
    pen.fill()
    pen.stroke()
    star(pen, centerX, y, radius * 0.6, effect.seed + 0.4)
    pen.fillStyle = CREAM
    pen.fill()
    if (text) lettering(pen, text, centerX, y, radius * 0.56, effect.color === CREAM ? '#FFC01C' : effect.color, font, -0.12 + jitter * 0.08)
    return
  }
  if (effect.kind === 'feixe') {
    const direction = Math.sign(place.targetX - x) || 1
    const from = x + direction * size * 0.34
    const length = (place.targetX - from) * Math.min(1, progress * 3)
    const thickness = size * 0.075 * (progress > 0.6 ? 1 - (progress - 0.6) / 0.4 : 1)
    if (thickness < 1) return
    const beamY = y - size * 0.02
    for (const [color, width] of [[INK, thickness * 1.7], [effect.color, thickness], [CREAM, thickness * 0.35]] as const) {
      pen.strokeStyle = color
      pen.lineWidth = width
      pen.beginPath()
      pen.moveTo(from, beamY)
      pen.lineTo(from + length, beamY)
      pen.stroke()
    }
    return
  }
  if (effect.kind === 'onda') {
    const direction = Math.sign(place.targetX - x) || 1
    const from = x + direction * size * 0.32
    const centerX = from + (place.targetX - from) * Math.min(1, progress * 1.7)
    star(pen, centerX, y - size * 0.03 - Math.sin(Math.PI * Math.min(1, progress * 1.7)) * size * 0.07, size * 0.085, effect.seed + progress * 5)
    pen.fillStyle = effect.color
    pen.fill()
    pen.stroke()
    return
  }
  if (calm) return
  pen.fillStyle = effect.color
  const count = effect.kind === 'poeira' ? 5 : 3
  for (let index = 0; index < count; index += 1) {
    const spread = Math.sin(effect.seed * 17 + index * 2.1)
    if (effect.kind === 'poeira') {
      const radius = size * 0.05 * effect.size * (1 - progress) * (1.4 + spread * 0.4)
      if (radius < 1) continue
      pen.beginPath()
      pen.arc(x + spread * size * (0.22 + 0.3 * progress), y + size * 0.38 - progress * size * 0.05 * (1 + index), radius, 0, Math.PI * 2)
    } else {
      const centerX = x + spread * size * 0.24
      const down = effect.kind === 'pingo' ? 1 : -1
      const centerY = y + down * (progress * size * 0.26 - size * 0.05) + index * size * 0.04
      const arm = size * 0.03 * (1 - progress * 0.6)
      pen.beginPath()
      if (effect.kind === 'pingo') pen.ellipse(centerX, centerY, arm * 0.8, arm * 1.25, 0, 0, Math.PI * 2)
      else {
        pen.rect(centerX - arm * 0.45, centerY - arm * 1.3, arm * 0.9, arm * 2.6)
        pen.rect(centerX - arm * 1.3, centerY - arm * 0.45, arm * 2.6, arm * 0.9)
      }
    }
    pen.stroke()
    pen.fill()
  }
}
