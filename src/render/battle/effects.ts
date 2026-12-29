import { HULL } from '@/data/balance'
import type { ClassId } from '@/data/classes'
import { classOf } from '@/data/classes'
import type { Side, Source } from '@/game/battle/events'
import type { GameText } from '@/data/text'
import { WEAPONS } from '@/data/weapons'
import { BLOCKED, CLASH, EVADES, FLIPPED, KNOCKOUT, SHATTERED, SOUNDS } from '@/i18n/battle'
import { CREAM, INK } from '../palette'
import { lettering, pop, ring, star } from './ink'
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
  readonly kind: 'estouro' | 'texto' | 'faisca' | 'anel' | 'cacos' | 'pingo' | 'cruz' | 'poeira'
  readonly tick: number
  readonly length: number
  /** Robô em volta do qual o efeito aparece. */
  readonly side: Side
  readonly color: string
  /** 0 a 1: tamanho do estouro ou do texto. */
  readonly size: number
  /** Altura em frações do robô, a partir do chão. */
  readonly high?: number
  /** Fração do robô a que o efeito fica do centro, para o lado do rival. */
  readonly near?: number
  readonly text?: GameText
  /** Número fixo por efeito, para variar posição e forma sem sorteio. */
  readonly seed: number
}

const number = (value: number, sign = ''): GameText => ({ pt: `${sign}${value}`, en: `${sign}${value}` })

/** Acertos seguidos da mesma arma viram um número só, para a tela não encher. */
const MERGE_TICKS = 13
/** Altura do acerto conforme o encaixe da arma. */
const HEIGHTS: Readonly<Record<Source, number>> = { bracoDireito: 0.44, bracoEsquerdo: 0.56, cabeca: 0.62, tronco: 0.48, pernas: 0.16, fusao: 0.5 }

export function effectsOf({ events, start, end, clashes }: Timeline): Effect[] {
  const effects: Effect[] = []
  const add = (effect: Omit<Effect, 'seed'>) => {
    const made = { ...effect, seed: effects.length * 0.618 }
    effects.push(made)
    return made
  }
  const sums = new Map<string, { tick: number; total: number; label: { -readonly [K in keyof Effect]: Effect[K] } }>()

  for (const tick of clashes) {
    add({ kind: 'anel', tick, length: 12, side: 'a', color: CREAM, size: 1, near: 0.4, high: 0.4 })
    add({ kind: 'faisca', tick, length: 9, side: 'a', color: '#FFC01C', size: 0.8, near: 0.4, high: 0.4 })
    if (tick === clashes[0]) add({ kind: 'texto', tick, length: 13, side: 'a', color: CREAM, size: 0.5, near: 0.4, high: 0.86, text: CLASH })
  }
  for (const event of events) {
    const { tick } = event
    if (event.type === 'hit') {
      const target = otherSide(event.side)
      const share = (event.damage * HULL) / start.robots[target].maxHp
      const fusion = event.source === 'fusao'
      const weapon = event.source === 'fusao' || event.source === 'tronco' ? undefined : start.robots[event.side].weapons[event.source]
      const info = weapon && WEAPONS[weapon.id]
      const power = info?.power ?? classOf(start.robots[event.side].pilots.tronco)
      const heavy = fusion || share > 0.05
      const place = { side: target, high: HEIGHTS[event.source], near: 0.2 }
      const shout = SOUNDS[power][tick % SOUNDS[power].length]
      if (heavy) add({ kind: 'estouro', tick, length: fusion ? 22 : 13, color: event.blocked ? CREAM : POWER_COLORS[power], size: fusion ? 1 : Math.min(0.85, 0.2 + share * 5), text: event.blocked ? BLOCKED : share > 0.075 || fusion ? shout : undefined, ...place })
      else add({ kind: 'faisca', tick, length: 7, color: event.blocked ? CREAM : POWER_COLORS[power], size: Math.min(0.7, 0.28 + share * 7), ...place })
      if (share > 0.12) add({ kind: 'anel', tick, length: 11, color: CREAM, size: Math.min(1, share * 5), ...place })
      const key = `${event.side}:${event.source}`
      const sum = sums.get(key)
      if (sum && tick - sum.tick < MERGE_TICKS) {
        sum.total += event.damage
        sum.label.text = number(sum.total)
        sum.label.size = Math.min(1, 0.4 + ((sum.total * HULL) / start.robots[target].maxHp) * 4)
      } else {
        const label = add({ kind: 'texto', tick, length: heavy ? 24 : 20, side: target, color: event.blocked ? '#E0C7A5' : CREAM, size: Math.min(1, 0.4 + share * 4), text: number(event.damage) })
        sums.set(key, { tick, total: event.damage, label })
      }
    } else if (event.type === 'evade') {
      if (event.reason !== 'longe') add({ kind: 'texto', tick, length: 20, side: event.reason === 'errou' ? event.side : otherSide(event.side), color: CREAM, size: 0.32, text: EVADES[event.reason] })
    } else if (event.type === 'curse') {
      add({ kind: 'pingo', tick, length: 14, side: event.side, color: POWER_COLORS.maldicao, size: 0.4 })
      if (event.damage >= 5) add({ kind: 'texto', tick, length: 13, side: event.side, color: '#CFE860', size: 0.3, text: number(event.damage) })
    } else if (event.type === 'heal' && event.amount >= 5) {
      add({ kind: 'cruz', tick, length: 20, side: event.side, color: POWER_COLORS.cura, size: 0.5 })
      add({ kind: 'texto', tick, length: 22, side: event.side, color: POWER_COLORS.cura, size: 0.4, text: number(event.amount, '+') })
    } else if (event.type === 'arena') {
      add({ kind: 'estouro', tick, length: 11, side: event.side, color: '#FF7468', size: 0.35, near: -0.24, high: 0.4 })
      add({ kind: 'texto', tick, length: 18, side: event.side, color: '#FF9D85', size: 0.5, text: number(event.damage) })
    } else if (event.type === 'break') {
      add({ kind: 'cacos', tick, length: 24, side: event.side, color: '#E0C7A5', size: 1, near: 0.32, high: 0.46 })
      add({ kind: 'texto', tick, length: 26, side: event.side, color: '#FFC01C', size: 0.36, high: 0.86, text: SHATTERED })
    } else if (event.type === 'status' && event.status === 'derrubado') {
      add({ kind: 'poeira', tick: tick + 5, length: 18, side: event.side, color: CREAM, size: 1 })
      add({ kind: 'texto', tick, length: 26, side: event.side, color: '#FFC01C', size: 0.55, high: 0.9, text: FLIPPED })
    }
  }
  const loser = otherSide(end.winner)
  add({ kind: 'anel', tick: end.tick, length: 16, side: loser, color: CREAM, size: 1.5 })
  add({ kind: 'estouro', tick: end.tick, length: 26, side: loser, color: '#FFC01C', size: 1, text: KNOCKOUT })
  add({ kind: 'cacos', tick: end.tick, length: 34, side: loser, color: '#877887', size: 1.4 })
  add({ kind: 'poeira', tick: end.tick + 3, length: 40, side: loser, color: CREAM, size: 1.5 })
  return effects.sort((a, b) => a.tick - b.tick)
}

export interface EffectPlace {
  readonly x: number
  readonly y: number
  readonly size: number
  readonly font: string
  /** Texto já no idioma da tela. */
  readonly text: string | null
}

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
    const base = effect.high !== undefined ? 0 : text && Number.isNaN(Number(text)) ? 0.36 : 0.18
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
  if (effect.kind === 'anel') {
    if (!calm) ring(pen, x, y, size * effect.size * (0.08 + 0.46 * Math.sqrt(progress)), size * 0.045 * (1 - progress), effect.color)
    return
  }
  if (effect.kind === 'faisca') {
    if (calm) return
    const rays = 6
    for (let index = 0; index < rays; index += 1) {
      const angle = (index / rays) * Math.PI * 2 + effect.seed * 7
      const long = size * 0.2 * effect.size * (0.7 + 0.5 * Math.abs(Math.sin(index * 3 + effect.seed)))
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const [near, far] = [long * progress, long * Math.min(1, 0.35 + progress)]
      const half = size * 0.018 * (1 - progress)
      pen.beginPath()
      pen.moveTo(x + cos * near - sin * half, y + sin * near + cos * half)
      pen.lineTo(x + cos * far, y + sin * far)
      pen.lineTo(x + cos * near + sin * half, y + sin * near - cos * half)
      pen.closePath()
      pen.fillStyle = index % 2 ? CREAM : effect.color
      pen.stroke()
      pen.fill()
    }
    return
  }
  if (calm) return
  if (effect.kind === 'cacos') {
    for (let index = 0; index < 9; index += 1) {
      const spread = Math.sin(effect.seed * 11 + index * 2.3)
      const age = progress * effect.length
      const side = size * 0.045 * effect.size * (0.6 + 0.4 * Math.abs(spread))
      pen.save()
      pen.translate(x + spread * size * 0.022 * age, Math.min(y + size * 0.42, y - size * (0.034 + 0.012 * Math.cos(index * 3)) * age + size * 0.0019 * age * age))
      pen.rotate(spread * age * 0.5)
      pen.beginPath()
      pen.moveTo(-side, side * 0.6)
      pen.lineTo(side * 0.2, -side)
      pen.lineTo(side, side * 0.7)
      pen.closePath()
      pen.fillStyle = index % 3 === 0 ? '#443750' : effect.color
      pen.stroke()
      pen.fill()
      pen.restore()
    }
    return
  }
  pen.fillStyle = effect.color
  const count = effect.kind === 'poeira' ? 5 + Math.round(effect.size * 3) : 3
  for (let index = 0; index < count; index += 1) {
    const spread = Math.sin(effect.seed * 17 + index * 2.1)
    if (effect.kind === 'poeira') {
      const radius = size * 0.05 * effect.size * (1 - progress) * (1.4 + spread * 0.4)
      if (radius < 1) continue
      pen.beginPath()
      pen.arc(x + spread * size * (0.22 + 0.3 * progress), y + size * 0.4 - progress * size * 0.05 * (1 + index), radius, 0, Math.PI * 2)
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
