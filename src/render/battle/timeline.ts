import { BATTLE, HULL } from '@/data/balance'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { WEAPON_SLOTS, WEAPONS, worksToppled, type WeaponInfo, type WeaponSlot } from '@/data/weapons'
import type { BattleEvent, EventOf, Side, Status } from '@/game/battle/events'

export const SIDES = ['a', 'b'] as const
export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a')

/** Golpe Fusão, do começo do preparo até o último acerto. */
export interface Swing {
  readonly from: number
  readonly hit: number
  readonly label: GameText
  /** Momentos em que o golpe acertou, errou ou fez efeito. Vazio se foi interrompido. */
  readonly beats: readonly number[]
  /** Quando o preparo foi interrompido. */
  readonly cancelled: number | null
}

/** Um uso de arma. */
export interface Use {
  readonly from: number
  /** Quando o tiro sai ou o golpe desce. */
  readonly launch: number
  /** Quando o primeiro acerto chega. */
  readonly hit: number
  /** Chegada de cada acerto, ao menos uma se o uso não foi interrompido. */
  readonly landed: readonly number[]
  readonly stopped: number | null
}

type Mark<T> = readonly [tick: number, value: T]

export interface Track {
  readonly moves: readonly { readonly tick: number; readonly x: number; readonly v: number }[]
  readonly hp: readonly Mark<number>[]
  readonly charge: readonly Mark<number>[]
  readonly swings: readonly Swing[]
  readonly uses: Readonly<Record<WeaponSlot, readonly Use[]>>
  /** Momentos em que a arma encostada feriu: broca, serra, chama e gelo. */
  readonly contacts: Readonly<Record<WeaponSlot, readonly number[]>>
  /** Quando o escudo de cada encaixe quebrou. */
  readonly breaks: Partial<Record<WeaponSlot, number>>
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
  /** Choques de frente. */
  readonly clashes: readonly number[]
  readonly sides: Readonly<Record<Side, Track>>
}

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

const isOurs = (side: Side) => (event: BattleEvent) => 'side' in event && event.side === side

function swingsOf(events: readonly BattleEvent[], side: Side): Swing[] {
  const mine = events.filter(isOurs(side))
  return mine.flatMap((windup) => {
    if (windup.type !== 'windup') return []
    const { tick: from, hitTick: hit, label } = windup
    const beats = [...new Set(mine.filter((event) => event.tick >= hit && event.tick < hit + 45 && 'source' in event && event.source === 'fusao' && event.type !== 'heal').map(({ tick }) => tick))]
    const stop = mine.find((event) => event.tick > from && event.tick <= hit && event.type === 'status' && (event.status === 'atordoado' || event.status === 'derrubado'))
    return [{ from, hit, label, beats, cancelled: beats.length === 0 && stop ? stop.tick : null }]
  })
}

const isLoose = ({ motion }: WeaponInfo) => motion === 'tiro' || motion === 'arco'

function usesOf(events: readonly BattleEvent[], side: Side, slot: WeaponSlot, info: WeaponInfo): Use[] {
  const mine = events.filter(isOurs(side))
  const fires = mine.filter((event): event is EventOf<'fire'> => event.type === 'fire' && event.source === slot)
  const beats = [...new Set(mine.filter(({ type }) => type === 'hit' || type === 'evade' || type === 'heal').filter((event) => 'source' in event && event.source === slot).map(({ tick }) => tick))]
  const stops = mine.flatMap((event) => (event.type === 'status' && (event.status === 'atordoado' || (event.status === 'derrubado' && !worksToppled(info))) ? [event.tick] : []))
  return fires.map(({ tick: from, launchTick: launch, hitTick: hit }, index) => {
    const next = fires[index + 1]?.hitTick ?? Number.POSITIVE_INFINITY
    const landed = beats.filter((tick) => tick >= hit && tick < next)
    const stopped = landed.length > 0 || isLoose(info) ? null : (stops.find((tick) => tick > from && tick <= hit) ?? null)
    return { from, launch, hit, landed: landed.length > 0 || stopped !== null ? landed : [hit], stopped }
  })
}

const bySlot = <T>(make: (slot: WeaponSlot) => T) => Object.fromEntries(WEAPON_SLOTS.map((slot) => [slot, make(slot)])) as Record<WeaponSlot, T>

function trackOf(events: readonly BattleEvent[], start: EventOf<'start'>, side: Side): Track {
  const { maxHp, x, weapons } = start.robots[side]
  const moves = [{ tick: 0, x, v: 0 }]
  const hp: Mark<number>[] = [[0, maxHp]]
  const charge: Mark<number>[] = [[0, 0]]
  const hurts: Mark<number>[] = []
  const blocks: number[] = []
  const dodges: number[] = []
  const status: Track['status'][number][] = []
  const glitches: Track['glitches'][number][] = []
  const notes: Mark<GameText>[] = []
  const breaks: Partial<Record<WeaponSlot, number>> = {}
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
        hurts.push([tick, (event.damage * HULL) / maxHp])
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
    else if (event.type === 'break' && event.slot !== 'tronco') breaks[event.slot] = tick
  }
  const uses = bySlot((slot) => {
    const weapon = weapons[slot]
    return weapon ? usesOf(events, side, slot, WEAPONS[weapon.id]) : []
  })
  const contacts = bySlot((slot) => {
    const weapon = weapons[slot]
    const motion = weapon && WEAPONS[weapon.id].motion
    if (motion !== 'contato' && motion !== 'jato') return []
    return events.flatMap((event) => ((event.type === 'hit' || event.type === 'evade') && event.side === side && event.source === slot ? [event.tick] : []))
  })
  return { moves, hp, charge, swings: swingsOf(events, side), uses, contacts, breaks, hurts, blocks, dodges, status, glitches, notes }
}

/** Organiza os eventos da luta para poder desenhar qualquer momento dela. */
export function buildTimeline(events: readonly BattleEvent[]): Timeline {
  const start = events[0]
  const end = events.at(-1)
  if (start?.type !== 'start' || end?.type !== 'end') throw new Error('Lista de eventos incompleta')
  const shrink = events.find((event): event is EventOf<'shrink'> => event.type === 'shrink') ?? null
  const clashes = events.filter(({ type }) => type === 'clash').map(({ tick }) => tick)
  return { events, start, end, shrink, clashes, sides: { a: trackOf(events, start, 'a'), b: trackOf(events, start, 'b') } }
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

export const usageAt = ({ uses }: Track, slot: WeaponSlot, tick: number) => lastAt(uses[slot], tick, ({ from }) => from)

/** De costas no chão neste momento, com o começo e o fim. */
export const fallAt = ({ status }: Track, tick: number) => status.find((item) => item.status === 'derrubado' && item.from <= tick && tick < item.to)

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
    fusing: showing !== null && tick < showing.hit,
    shout: glitch && tick < glitch.to ? glitch.line : note && tick < note[0] + NOTE_TICKS ? note[1] : null,
  }
}
