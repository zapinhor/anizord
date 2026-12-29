import { BATTLE } from '@/data/balance'
import type { ClassId } from '@/data/classes'
import { LEFT_ARM, RIGHT_ARM, SPECIAL } from '@/data/moves'
import { classOf } from '@/data/classes'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import type { BattleEvent, EventOf, Side, Source, Status } from '@/game/battle/events'

export const SIDES = ['a', 'b'] as const
export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a')

/** Um golpe do começo do preparo até o último acerto. */
export interface Swing {
  readonly from: number
  readonly hit: number
  readonly source: Source
  readonly classId: ClassId
  readonly label: GameText
  /** Golpe de longe: o robô atira em vez de avançar. */
  readonly ranged: boolean
  /** Momentos em que o golpe acertou, errou ou fez efeito. Vazio se foi interrompido. */
  readonly beats: readonly number[]
  /** Quando o preparo foi interrompido. */
  readonly cancelled: number | null
}

type Mark<T> = readonly [tick: number, value: T]

export interface Track {
  readonly moves: readonly { readonly tick: number; readonly x: number; readonly v: number }[]
  readonly hp: readonly Mark<number>[]
  readonly charge: readonly Mark<number>[]
  readonly swings: readonly Swing[]
  /** Acertos sofridos: momento e fração da vida máxima. */
  readonly hurts: readonly Mark<number>[]
  readonly blocks: readonly number[]
  readonly dodges: readonly number[]
  readonly status: readonly { readonly from: number; readonly to: number; readonly status: Status }[]
  readonly glitches: readonly { readonly from: number; readonly to: number; readonly slot: SlotId; readonly line: GameText }[]
  readonly notes: readonly Mark<GameText>[]
}

export interface Timeline {
  readonly events: readonly BattleEvent[]
  readonly start: EventOf<'start'>
  readonly end: EventOf<'end'>
  readonly shrink: EventOf<'shrink'> | null
  readonly sides: Readonly<Record<Side, Track>>
}

const RANGED_FROM = 2.6

/** Último item da lista que já começou no momento `tick`, ou undefined. */
export function lastAt<T>(list: readonly T[], tick: number, tickOf: (item: T) => number): T | undefined {
  let [low, high] = [0, list.length]
  while (low < high) {
    const middle = (low + high) >> 1
    if (tickOf(list[middle] as T) <= tick) low = middle + 1
    else high = middle
  }
  return list[low - 1]
}

const markAt = <T>(marks: readonly Mark<T>[], tick: number) => lastAt(marks, tick, ([at]) => at)?.[1]

function reachOf(source: Source, classId: ClassId): number {
  if (source === 'bracoDireito') return RIGHT_ARM[classId].range
  if (source === 'bracoEsquerdo') {
    const left = LEFT_ARM[classId]
    return left.kind === 'arma' ? left.move.range : 0
  }
  const special = SPECIAL[classId]
  return source === 'cabeca' && special.kind === 'ataque' ? special.move.range : 0
}

function swingsOf(events: readonly BattleEvent[], start: EventOf<'start'>, side: Side): Swing[] {
  const mine = events.filter((event) => 'side' in event && event.side === side)
  const windups = mine.filter((event): event is EventOf<'windup'> => event.type === 'windup')
  return windups.map((windup, index) => {
    const { tick: from, hitTick: hit, source, label } = windup
    // O próximo preparo pode começar no mesmo passo em que este golpe acerta.
    const next = windups[index + 1]?.tick ?? Number.POSITIVE_INFINITY
    const effects = mine.filter((event) => event.tick >= hit && event.tick <= next && 'source' in event && event.source === source && ['hit', 'evade', 'chaos', 'heal'].includes(event.type))
    const support = mine.find((event) => event.tick === hit && event.type === 'status' && event.status !== 'atordoado')
    const beats = [...new Set(effects.filter(({ type }) => type !== 'heal').map(({ tick }) => tick))]
    if (beats.length === 0 && (support || effects[0]?.tick === hit)) beats.push(hit)
    const stop = mine.find(
      (event) => event.tick > from && event.tick <= hit && ((event.type === 'status' && event.status === 'atordoado') || (event.type === 'glitch' && event.slot === source)),
    )
    const classId = classOf(start.robots[side].pilots[source === 'fusao' ? 'tronco' : source])
    return { from, hit, source, classId, label, ranged: reachOf(source, classId) >= RANGED_FROM, beats, cancelled: beats.length === 0 ? (stop?.tick ?? hit) : null }
  })
}

function trackOf(events: readonly BattleEvent[], start: EventOf<'start'>, side: Side): Track {
  const { maxHp, x } = start.robots[side]
  const moves = [{ tick: 0, x, v: 0 }]
  const hp: Mark<number>[] = [[0, maxHp]]
  const charge: Mark<number>[] = [[0, 0]]
  const hurts: Mark<number>[] = []
  const blocks: number[] = []
  const dodges: number[] = []
  const status: Track['status'][number][] = []
  const glitches: Track['glitches'][number][] = []
  const notes: Mark<GameText>[] = []
  for (const event of events) {
    const { tick } = event
    if (event.type === 'end') {
      moves.push({ tick, x: event.x[side], v: 0 })
      hp.push([tick, event.hp[side]])
    }
    if (!('side' in event)) continue
    if (event.side !== side) {
      if (event.type === 'hit') {
        hp.push([tick, event.hp])
        hurts.push([tick, event.damage / maxHp])
        if (event.blocked) blocks.push(tick)
      } else if (event.type === 'evade' && event.reason === 'esquivou') dodges.push(tick)
      continue
    }
    if (event.type === 'move') moves.push({ tick, x: event.x, v: event.v })
    else if (event.type === 'curse' || event.type === 'heal' || event.type === 'arena') hp.push([tick, event.hp])
    else if (event.type === 'charge') charge.push([tick, event.value])
    else if (event.type === 'status') status.push({ from: tick, to: event.untilTick, status: event.status })
    else if (event.type === 'glitch') glitches.push({ from: tick, to: event.untilTick, slot: event.slot, line: event.line })
    else if (event.type === 'chaos') notes.push([tick, event.label])
  }
  return { moves, hp, charge, swings: swingsOf(events, start, side), hurts, blocks, dodges, status, glitches, notes }
}

/** Organiza os eventos da luta para poder desenhar qualquer momento dela. */
export function buildTimeline(events: readonly BattleEvent[]): Timeline {
  const start = events[0]
  const end = events.at(-1)
  if (start?.type !== 'start' || end?.type !== 'end') throw new Error('Lista de eventos incompleta')
  const shrink = events.find((event): event is EventOf<'shrink'> => event.type === 'shrink') ?? null
  return { events, start, end, shrink, sides: { a: trackOf(events, start, 'a'), b: trackOf(events, start, 'b') } }
}

export function positionAt({ moves }: Track, tick: number): { x: number; v: number } {
  const move = lastAt(moves, tick, (item) => item.tick) ?? moves[0]
  if (!move) return { x: 0, v: 0 }
  return { x: move.x + (move.v * Math.max(0, tick - move.tick)) / BATTLE.ticksPerSecond, v: move.v }
}

export function halfWidthAt({ start, shrink }: Timeline, tick: number): number {
  if (!shrink || tick <= shrink.tick) return start.halfWidth
  const progress = Math.min(1, (tick - shrink.tick) / (shrink.untilTick - shrink.tick))
  return start.halfWidth + (shrink.toHalfWidth - start.halfWidth) * progress
}

export const swingAt = ({ swings }: Track, tick: number) => lastAt(swings, tick, ({ from }) => from)

/** Golpe anterior ao atual, que ainda pode estar recolhendo o braço. */
export function previousSwing({ swings }: Track, current: Swing): Swing | undefined {
  return lastAt(swings, current.from - 1, ({ from }) => from)
}

export interface SideHud {
  readonly hp: number
  readonly charge: number
  readonly status: readonly Status[]
  /** Nome do golpe em preparo ou recém-dado. */
  readonly move: GameText | null
  readonly fusing: boolean
  /** Bronca entre rivais ou resultado sorteado pelo caos. */
  readonly shout: GameText | null
}

const LABEL_TICKS = 18
const NOTE_TICKS = 40

export function hudAt(track: Track, tick: number): SideHud {
  const swing = swingAt(track, tick)
  const showing = swing && swing.cancelled === null && tick < Math.max(swing.hit, ...swing.beats) + LABEL_TICKS ? swing : null
  const glitch = lastAt(track.glitches, tick, ({ from }) => from)
  const note = lastAt(track.notes, tick, ([at]) => at)
  const active = track.status.filter(({ from, to }) => from <= tick && tick < to).map(({ status }) => status)
  return {
    hp: markAt(track.hp, tick) ?? 0,
    charge: markAt(track.charge, tick) ?? 0,
    status: [...new Set(active)],
    move: showing?.label ?? null,
    fusing: showing?.source === 'fusao' && tick < showing.hit,
    shout: glitch && tick < glitch.to ? glitch.line : note && tick < note[0] + NOTE_TICKS ? note[1] : null,
  }
}
