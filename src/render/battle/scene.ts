import { PILOT_BY_ID } from '@/data/pilots'
import type { GameText } from '@/data/text'
import type { Side } from '@/game/battle/events'
import type { Point } from '../geometry'
import { INK } from '../palette'
import { buildBackdrop, drawPress, type ArenaSize, type Backdrop } from './arena'
import { drawEffect, effectsOf, type Effect } from './effects'
import { drawMedal, drawParachute } from './finale'
import { poseAt, winnerPose, type Pose } from './pose'
import { armsOf, buildRig, drawRig, pointOn, setsOf, type Placement, type Rig } from './rig'
import { drawShots } from './shots'
import { drawStatus } from './status'
import { halfWidthAt, lastAt, otherSide, positionAt, SIDES, swingAt, type Timeline } from './timeline'

/** Passos de entrada antes da luta e de comemoração depois dela. */
export const INTRO_TICKS = 36
export const OUTRO_TICKS = 78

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
  private readonly ejected: HTMLImageElement

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly timeline: Timeline,
  ) {
    this.pen = canvas.getContext('2d')
    this.effects = effectsOf(timeline)
    this.font = getComputedStyle(canvas).fontFamily || 'sans-serif'
    // Quem pilota a cabeça do robô derrotado sai de paraquedas. Sem a imagem, desce só a cápsula.
    this.ejected = new Image()
    this.ejected.referrerPolicy = 'no-referrer'
    const loser = timeline.start.robots[otherSide(timeline.end.winner)]
    const pilot = PILOT_BY_ID.get(loser.pilots.cabeca)
    if (pilot) this.ejected.src = pilot.image
  }

  /** Refaz as imagens quando o tamanho da tela muda. */
  resize(width: number, height: number, deviceRatio: number): void {
    const ratio = Math.min(MAX_RATIO, Math.max(1, deviceRatio))
    if (this.size && this.size.width === width && this.size.height === height && this.size.ratio === ratio) return
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.size = { width, height, ratio, ground: Math.round(height * 0.87) }
    this.robot = Math.min(height * 0.76, width * 0.47)
    this.backdrop = buildBackdrop(this.size)
    const { a, b } = this.timeline.start.robots
    this.rigs = { a: buildRig(setsOf(a.parts), a.weapons, this.robot * ratio), b: buildRig(setsOf(b.parts), b.weapons, this.robot * ratio) }
  }

  /** Distância na tela entre os centros. Perto cresce rápido, longe quase não muda, e ninguém sai do quadro. */
  private separation(gap: number, width: number): number {
    const near = this.robot * 0.8
    const far = Math.max(near * 1.1, Math.min(width - this.robot * 0.84, this.robot * 1.75))
    return near + (far - near) * (1 - Math.exp(-(gap - 1) / 2.1))
  }

  private pose(side: Side, tick: number): Pose {
    const { sides, end, start } = this.timeline
    const pose = poseAt(sides[side], Math.min(tick, end.tick), side === 'a' ? 0 : 1.7, start.robots[side].weapons)
    if (tick < 0) return { ...pose, forward: pose.forward - 420 * (Math.min(1, -tick / 24) ** 2) }
    const age = tick - end.tick
    if (age <= 0) return pose
    return side === end.winner ? winnerPose(pose, age) : pose
  }

  private shake(tick: number): readonly [number, number] {
    let power = 0
    for (const side of SIDES) {
      const hurt = lastAt(this.timeline.sides[side].hurts, tick, ([at]) => at)
      if (hurt) power = Math.max(power, Math.min(1, hurt[1] * 9) * Math.max(0, 1 - (tick - hurt[0]) / 8))
    }
    const clash = lastAt(this.timeline.clashes, tick, (at) => at)
    if (clash !== undefined) power = Math.max(power, 0.8 * Math.max(0, 1 - (tick - clash) / 7))
    const over = tick - this.timeline.end.tick
    if (over >= 0) power = Math.max(power, 1.4 * Math.max(0, 1 - over / 14))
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
    const [shakeX, shakeY] = calm ? [0, 0] : this.shake(tick)
    pen.translate(shakeX, shakeY)
    pen.drawImage(backdrop.far, -middle * robot * 0.035, 0, width, height)
    pen.drawImage(backdrop.near, -middle * robot * 0.09, 0, width, height)

    const half = halfWidthAt(timeline, clock)
    drawPress(pen, size, width / 2 + (-half - middle) * scale - robot * 0.36, 1)
    drawPress(pen, size, width / 2 + (half - middle) * scale + robot * 0.36, -1)

    const { end, sides } = timeline
    const over = tick - end.tick
    const loser = otherSide(end.winner)
    const poses = { a: this.pose('a', tick), b: this.pose('b', tick) }
    const place = (side: Side): Placement => ({ x: center[side], ground: ground + robot * 0.012, size: robot, facing: side === 'a' ? 1 : -1 })
    // Quem está batendo fica na frente. Depois da luta, o vencedor.
    const attacker = over > 0 ? end.winner : this.latestAttacker(clock)
    for (const side of [otherSide(attacker), attacker]) {
      const pose = poses[side]
      const spot = place(side)
      const burst = side === loser && over > 0 ? over : 0
      if (burst === 0) {
        pen.fillStyle = INK
        pen.beginPath()
        pen.ellipse(center[side] + (spot.facing * pose.forward * robot) / 640, spot.ground, Math.max(robot * 0.1, robot * (0.36 - pose.up * 0.0009)), robot * 0.026, 0, 0, Math.PI * 2)
        pen.fill()
      }
      drawRig(pen, rigs[side], pose, spot, { track: sides[side], tick: over > 0 ? end.tick : tick, burst })
    }

    if (over <= 0 && tick >= 0) {
      for (const side of SIDES) {
        const spot = place(side)
        const target: Point = [center[otherSide(side)] - spot.facing * robot * 0.14, spot.ground - robot * 0.42]
        for (const arm of armsOf(rigs[side])) drawShots({ pen, track: sides[side], arm, tick, muzzle: pointOn(arm, arm.muzzle, poses[side], spot), target, place: spot })
        const lying = poses[side].lean < -30
        const head: Point = lying ? [center[side] - spot.facing * robot * 0.12, spot.ground - robot * 0.3] : [center[side] + spot.facing * robot * (0.04 + poses[side].forward / 640), spot.ground - robot * (0.7 + poses[side].up / 640)]
        drawStatus(pen, sides[side], tick, head, spot)
      }
    }

    for (const effect of this.effects) {
      if (effect.tick > tick) break
      const progress = (tick - effect.tick) / effect.length
      if (progress > 1) continue
      const facing = effect.side === 'a' ? 1 : -1
      const x = center[effect.side] + facing * robot * (effect.near ?? 0)
      drawEffect(pen, effect, progress, { x, y: ground - robot * (effect.high ?? 0.5), size: robot, font: this.font, text: effect.text ? translate(effect.text) : null }, calm)
    }
    if (over > 0) {
      drawParachute(pen, this.ejected, over, { x: center[loser], ground, size: robot, facing: loser === 'a' ? 1 : -1 })
      drawMedal(pen, over, { x: center[end.winner], ground, size: robot, facing: 1 })
    }
    pen.setTransform(1, 0, 0, 1, 0, 0)
  }

  private latestAttacker(tick: number): Side {
    const last = (side: Side) => {
      const track = this.timeline.sides[side]
      const hands = [...track.uses.bracoDireito, ...track.uses.bracoEsquerdo].filter(({ from }) => from <= tick).map(({ from }) => from)
      return Math.max(swingAt(track, tick)?.from ?? -1, ...hands)
    }
    return last('b') > last('a') ? 'b' : 'a'
  }
}
