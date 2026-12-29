import type { GameText } from '@/data/text'
import type { Side } from '@/game/battle/events'
import { INK } from '../palette'
import { buildBackdrop, drawPress, type ArenaSize, type Backdrop } from './arena'
import { drawEffect, effectsOf, type Effect } from './effects'
import { fallenPose, poseAt, winnerPose, type Pose } from './pose'
import { buildRig, drawRig, setsOf, type Rig } from './rig'
import { halfWidthAt, lastAt, otherSide, positionAt, SIDES, swingAt, type Timeline } from './timeline'

/** Passos de entrada antes da luta e de comemoração depois dela. */
export const INTRO_TICKS = 36
export const OUTRO_TICKS = 62

const MAX_RATIO = 2

export interface DrawOptions {
  /** Menos tremor, menos partículas. */
  readonly calm: boolean
  readonly translate: (text: GameText) => string
}

/** Desenha qualquer momento da luta num canvas 2D. Não decide nada: só mostra os eventos. */
export class BattleScene {
  private readonly pen: CanvasRenderingContext2D | null
  private readonly effects: readonly Effect[]
  private readonly font: string
  private size: ArenaSize | null = null
  private backdrop: Backdrop | null = null
  private rigs: Readonly<Record<Side, Rig>> | null = null
  private robot = 0

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly timeline: Timeline,
  ) {
    this.pen = canvas.getContext('2d')
    this.effects = effectsOf(timeline)
    this.font = getComputedStyle(canvas).fontFamily || 'sans-serif'
  }

  /** Refaz as imagens quando o tamanho da tela muda. */
  resize(width: number, height: number, deviceRatio: number): void {
    const ratio = Math.min(MAX_RATIO, Math.max(1, deviceRatio))
    if (this.size && this.size.width === width && this.size.height === height && this.size.ratio === ratio) return
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.size = { width, height, ratio, ground: Math.round(height * 0.87) }
    this.robot = Math.min(height * 0.86, width * 0.54)
    this.backdrop = buildBackdrop(this.size)
    const { a, b } = this.timeline.start.robots
    this.rigs = { a: buildRig(setsOf(a.parts), this.robot * ratio), b: buildRig(setsOf(b.parts), this.robot * ratio) }
  }

  /** Distância na tela entre os centros. Perto cresce rápido, longe quase não muda, e ninguém sai do quadro. */
  private separation(gap: number, width: number): number {
    const near = this.robot * 0.74
    const far = Math.max(near * 1.1, Math.min(width - this.robot * 0.84, this.robot * 1.75))
    return near + (far - near) * (1 - Math.exp(-(gap - 1) / 2.1))
  }

  private pose(side: Side, tick: number): Pose {
    const { sides, end } = this.timeline
    const pose = poseAt(sides[side], Math.min(tick, end.tick), side === 'a' ? 0 : 1.7)
    if (tick < 0) return { ...pose, forward: pose.forward - 420 * (Math.min(1, -tick / 24) ** 2) }
    const age = tick - end.tick
    if (age <= 0) return pose
    return side === end.winner ? winnerPose(pose, age) : fallenPose(pose, age)
  }

  private shake(tick: number): readonly [number, number] {
    let power = 0
    for (const side of SIDES) {
      const hurt = lastAt(this.timeline.sides[side].hurts, tick, ([at]) => at)
      if (hurt) power = Math.max(power, Math.min(1, hurt[1] * 9) * Math.max(0, 1 - (tick - hurt[0]) / 8))
    }
    const reach = power * this.robot * 0.035
    return [Math.sin(tick * 5.1) * reach, Math.cos(tick * 6.7) * reach * 0.6]
  }

  draw(tick: number, { calm, translate }: DrawOptions): void {
    const { pen, size, backdrop, rigs, timeline, robot } = this
    if (!pen || !size || !backdrop || !rigs) return
    const { width, height, ground, ratio } = size
    const clock = Math.max(0, Math.min(tick, timeline.end.tick))
    const at = { a: positionAt(timeline.sides.a, clock).x, b: positionAt(timeline.sides.b, clock).x }
    const gap = Math.max(0.5, at.b - at.a)
    const middle = (at.a + at.b) / 2
    const apart = this.separation(gap, width)
    const scale = apart / gap
    const center = { a: width / 2 - apart / 2, b: width / 2 + apart / 2 }

    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.drawImage(backdrop.sky, 0, 0, width, height)
    const [shakeX, shakeY] = calm ? [0, 0] : this.shake(clock)
    pen.translate(shakeX, shakeY)
    pen.drawImage(backdrop.far, -middle * robot * 0.035, 0, width, height)
    pen.drawImage(backdrop.near, -middle * robot * 0.09, 0, width, height)

    const half = halfWidthAt(timeline, clock)
    drawPress(pen, size, width / 2 + (-half - middle) * scale - robot * 0.36, 1)
    drawPress(pen, size, width / 2 + (half - middle) * scale + robot * 0.36, -1)

    // Quem está batendo fica na frente. Depois da luta, o vencedor.
    const attacker = tick > timeline.end.tick ? timeline.end.winner : this.latestAttacker(clock)
    for (const side of [otherSide(attacker), attacker]) {
      const pose = this.pose(side, tick)
      const facing = side === 'a' ? 1 : -1
      const x = center[side] + (facing * pose.forward * robot) / 640
      pen.fillStyle = INK
      pen.beginPath()
      pen.ellipse(x, ground + robot * 0.012, robot * (0.36 - pose.up * 0.0012), robot * 0.026, 0, 0, Math.PI * 2)
      pen.fill()
      drawRig(pen, rigs[side], pose, { x: center[side], ground: ground + robot * 0.012, size: robot, facing })
    }

    for (const effect of this.effects) {
      if (effect.tick > tick) break
      const progress = (tick - effect.tick) / effect.length
      if (progress > 1) continue
      const place = { x: center[effect.side], y: ground - robot * 0.52, targetX: center[otherSide(effect.side)], size: robot, font: this.font, text: effect.text ? translate(effect.text) : null }
      drawEffect(pen, effect, progress, place, calm)
    }
    pen.setTransform(1, 0, 0, 1, 0, 0)
  }

  private latestAttacker(tick: number): Side {
    const { a, b } = this.timeline.sides
    return (swingAt(b, tick)?.from ?? -1) > (swingAt(a, tick)?.from ?? -1) ? 'b' : 'a'
  }
}
